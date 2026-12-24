import express from "express";
import { once } from "node:events";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { board, corners, dart } from "./board.mjs";
import { geometry } from "../src/vision/geometry.js";
import { checkBull } from "./bull.mjs";
const server = express().use(express.static("dist")).listen(0, "127.0.0.1");
await once(server, "listening");
const host = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
  serviceWorkers: "block",
});
page.setDefaultTimeout(7500);
const snap = async (name) => {
  if (!process.env.CAPTURE) return;
  await page.waitForTimeout(300);
  await page.screenshot({ path: process.env.CAPTURE + "/" + name + ".png" });
};
const errors = [],
  unexpected = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
const button = (name) => page.getByRole("button", { name, exact: true });
const tap = (name) => button(name).last().tap();
const phase = (name) =>
  page.locator(`.vStatus[data-stage="${name}"]`).waitFor();
const grid = geometry(corners),
  empty = board(),
  t20 = dart(empty, grid.toImage([0, -103]), 25),
  wire = dart(t20, grid.toImage([-107, 0]), -65);
async function show(frame) {
  await page.evaluate(
    (b64) => window.paint(b64),
    Buffer.from(frame.data).toString("base64"),
  );
}
try {
  await page.addInitScript(() => {
    window.denied = true;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 480;
    window.paint = (b64) => {
      const image = new ImageData(
        Uint8ClampedArray.from(atob(b64), (s) => s.charCodeAt(0)),
        480,
        480,
      );
      canvas.getContext("2d").putImageData(image, 0, 0);
    };
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      window.requested = constraints;
      if (window.denied) throw new DOMException("Test", "NotAllowedError");
      const stream = canvas.captureStream(10);
      setInterval(() => canvas.getContext("2d").fillRect(0, 0, 1, 1), 90);
      window.track = stream.getVideoTracks()[0];
      if (window.delay) await new Promise((r) => (window.resolveCamera = r));
      return stream;
    };
  });
  await page.route("**/*", (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (req.method() !== "GET" || !url.href.startsWith(host))
      unexpected.push(req.method() + " " + url.pathname);
    if (url.pathname === "/api/state")
      return route.fulfill({
        json: {
          user: null,
          games: [],
          links: [],
          prizes: [],
          epoch: 20776,
          day: 20806,
          cloud: true,
        },
      });
    if (url.pathname.startsWith("/api/")) return route.fulfill({ json: {} });
    return route.continue();
  });
  await page.goto(host);
  await tap("Jouer");
  await page.getByText("501 Classique", { exact: true }).click();
  await tap("Commencer");
  await tap("Dartly Vision");
  await button("Activer la caméra").waitFor();
  await snap("vision-guide");
  assert.equal(await page.evaluate(() => window.requested), undefined);
  await tap("Activer la caméra");
  await page.getByText(/Accès refusé/).waitFor();
  await page.evaluate(() => (window.denied = false));
  await show(empty);
  await tap("Réessayer");
  await button("Détecter").waitFor();
  assert.equal(await page.evaluate(() => window.requested.audio), false);
  assert.equal(
    await page.evaluate(() => window.requested.video.facingMode.ideal),
    "environment",
  );
  await tap("Tourner à gauche");
  await tap("Agrandir");
  await tap("Détecter");
  await page.getByText(/Anneaux ·/).waitFor();
  await page.getByRole("checkbox", { name: /Mémoriser/ }).check();
  await snap("vision-calibration");
  await tap("Cible vide et alignée");
  await phase("ready");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("vision-layout-v1")),
  );
  assert.equal(saved.flat().length, 8);
  await snap("vision-ready101");
  await tap("Analyser le lancer");
  await page.getByText(/Aucun impact net/).waitFor();
  await tap("Reprendre le direct");
  await tap("Dicter un lancer");
  await page.getByLabel("Zone dictée").waitFor();
  await show(t20);
  await page.waitForTimeout(500);
  assert.equal(await page.locator(".vSlots button:enabled").count(), 0);
  await tap("Fermer la dictée");
  await phase("dart");
  await snap("vision-assist");
  assert.equal(
    await page.locator(".vStatus strong").innerText(),
    "T20 · 60 pts",
  );
  await tap("Analyser le lancer");
  await page.getByText(/À confirmer/).waitFor();
  assert.equal(await page.locator(".vSlots button:enabled").count(), 0);
  await tap("Ajouter");
  await phase("ready");
  await tap("Auto");
  await show(wire);
  await phase("dart");
  await page.waitForTimeout(500);
  await snap("vision-wire");
  assert.equal(await page.locator(".vSlots button:enabled").count(), 1);
  assert.match(await page.locator(".vStatus").innerText(), /fil/);
  const aim = async (x, y) => {
    const b = await page.locator(".vSight").boundingBox(),
      [u, v] = grid.toImage([x, y]);
    await page.touchscreen.tap(
      b.x + (u / 480) * b.width,
      b.y + (v / 480) * b.height,
    );
  };
  await aim(-103, 0);
  await tap("Ajouter");
  await tap("Raté");
  await page.locator(".vSlots button").last().tap();
  await aim(0, 0);
  await tap("Corriger");
  assert.equal(await page.locator(".vPts").innerText(), "143 pts");
  await tap("Valider");
  await phase("remove");
  await show(empty);
  await phase("ready");
  await show(dart(empty, grid.toImage([0, 0]), -30));
  await page.locator(".vSlots").getByText("Bull", { exact: false }).waitFor();
  await page.waitForTimeout(800);
  assert.equal(await page.locator(".vSlots button:enabled").count(), 1);
  await page.setViewportSize({ width: 1150, height: 780 });
  await snap("vision-desktop");
  await show(empty);
  await phase("gone");
  await page.locator(".vSlots button").first().tap();
  await tap("Raté");
  await phase("ready");
  assert.equal(await page.locator(".vSlots button:enabled").count(), 1);
  await page.locator(".vSlots button").first().tap();
  await page.getByText("Corrige le tir 1 sur l’image").waitFor();
  await aim(0, 0);
  await tap("Corriger");
  await tap("Quitter Vision");
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await page.locator(".darts").getByText("Bull").waitFor();
  await tap("Dartly Vision");
  await tap("Activer la caméra");
  await page.getByText(/Repères chargés/).waitFor();
  // Force movement on every read so the camera never reaches three quiet frames.
  await page.evaluate(() => {
    const read = CanvasRenderingContext2D.prototype.getImageData;
    let tick = 0;
    CanvasRenderingContext2D.prototype.getImageData = function (...args) {
      const image = read.apply(this, args);
      if (window.shaking && ++tick % 2) image.data.fill(0);
      return image;
    };
    window.shaking = true;
  });
  await tap("Cible vide et alignée");
  await button("Confirmer la cible vide").waitFor();
  await page.evaluate(() => (window.shaking = false));
  await tap("Confirmer la cible vide");
  await phase("ready");
  await show(t20);
  await phase("dart");
  await page.getByText(/Référence manuelle/).waitFor();
  assert.equal(await page.locator(".vSlots button:enabled").count(), 1);
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await page.evaluate(() => (window.delay = true));
  await tap("Dartly Vision");
  await tap("Activer la caméra");
  await page.waitForFunction(() => window.resolveCamera !== undefined);
  await tap("Quitter Vision");
  await page.evaluate(() => window.resolveCamera());
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await page.evaluate(() => localStorage.removeItem("active-guest"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await checkBull(page);
  await tap("Dicter un lancer");
  await page.getByLabel("Zone dictée").fill("simple bull");
  await page.getByText("Bull · 50 pts").waitFor();
  await tap("Fermer la dictée");
  await page.evaluate(() => (window.denied = false));
  await show(empty);
  await tap("Dartly Vision");
  await tap("Activer la caméra");
  await page.getByText(/Repères chargés/).waitFor();
  await tap("Détecter");
  await page.getByText(/Anneaux ·/).waitFor();
  await tap("Cible vide et alignée");
  await phase("ready");
  await page.locator('.vSight [data-out="Bull"]').waitFor();
  await aim(0, -12);
  assert.equal(
    await page.locator(".vStatus strong").innerText(),
    "Bull · 50 pts",
  );
  await tap("Ajouter");
  await page.getByText("Finition réussie", { exact: true }).waitFor();
  assert.equal(await page.locator(".vSight [data-out]").count(), 0);
  await tap("Quitter Vision");
  assert.deepEqual(errors, []);
  assert.deepEqual(unexpected, []);
  console.log(
    "Vision · consent, denial, calibration, synthetic video, assisted & auto, wire correction, retract, manual mode and camera shutdown OK",
  );
} catch (e) {
  console.error((await page.locator("body").innerText()).slice(-800));
  await snap("vision-error");
  throw e;
} finally {
  await browser.close();
  server.close();
}
