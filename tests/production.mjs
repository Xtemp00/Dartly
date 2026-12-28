// Run explicitly after the Netlify deployment, never as part of local CI.
// The clean browser context uses a synthetic camera and never completes a game.
import { checkCricket } from "./cricket.mjs";
import { checkBull, checkDailyBull } from "./bull.mjs";
import { board, corners, dart } from "./board.mjs";
import { geometry } from "../src/vision/geometry.js";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const local = await readFile("dist/index.html", "utf-8");
const { version } = JSON.parse(await readFile("package.json", "utf8"));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
    hasTouch: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(65000);
  const response = await page.goto("https://dartly-spk9.netlify.app/");
  const script = await page.locator("script[type=module]").getAttribute("src");
  assert(
    script && local.includes(script),
    "Le script publié diffère de la version locale",
  );
  assert(
    await page.evaluate(async (script) => (await fetch(script)).ok, script),
  );
  const state = await page.evaluate(() =>
    fetch("/api/state").then((r) => r.json()),
  );
  assert.equal(state.user, null);
  const status = await page.evaluate(() =>
    fetch("/api/shop", {
      method: "POST",
      headers: { "X-Dartly": "1", "Content-Type": "application/json" },
      body: JSON.stringify({ action: "list" }),
    }).then((r) => r.status),
  );
  assert.equal(status, 401);
  await page.locator(".shopEntry").tap();
  await page.locator(".merchCard").first().waitFor();
  assert.equal(await page.locator(".merchCard").count(), 15);
  await page
    .locator(".merchDart")
    .evaluateAll((images) => Promise.all(images.map((i) => i.decode())));
  await page.locator(".merchCard").first().tap();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Connexion", exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Retour", exact: true }).tap();
  await page.getByLabel("Catégorie de la boutique").selectOption("theme");
  assert.equal(await page.locator(".merchCard").count(), 10);
  await page.getByRole("button", { name: "Fermer", exact: true }).tap();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  {
    const ok = await page.evaluate(async () => {
      const files = [
        ...Array.from({ length: 6 }, (_, i) => "/season/" + i + ".svg"),
        ...Array.from({ length: 8 }, (_, i) => "/club/" + i + ".svg"),
      ];
      return Promise.all(
        files.map(async (src) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          return img.naturalWidth > 0;
        }),
      );
    });
    assert(ok.every(Boolean));
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    await tap("Jouer");
    await page.getByText("1001 Intégral", { exact: true }).tap();
    await page.locator("dialog").waitFor();
    await page
      .getByRole("combobox", { name: "Finition" })
      .selectOption("1001-alt");
    await page.getByText("1001 · Libre", { exact: true }).waitFor();
    await tap("Fermer");
    await tap("Accueil");
    console.log(
      "Division emblems, club crests and optional checkout rules confirmed on public site.",
    );
  }
  await page.locator(".raceCard").waitFor();
  await page.waitForTimeout(500);
  if (process.env.CAPTURE)
    await page.screenshot({
      path: process.env.CAPTURE + "/live-" + version + ".png",
    });
  {
    const permissions = response.headers()["permissions-policy"];
    console.log(
      "Site preferences:",
      permissions,
      "Account flow:",
      state.usernameAuth ? "username" : "email",
    );
    assert(permissions.includes("camera=(self)"));
    const count = await page.evaluate(async () => {
      const keys = await caches.keys();
      const cache = await caches.open(
        keys.find((k) => k.startsWith("dartly-")),
      );
      return (await cache.keys()).filter((q) =>
        /\/(?:awards\/\d+\.svg|medal\d+\.webp)$/.test(q.url),
      ).length;
    });
    assert.equal(count, 200);
    const awards = await page.evaluate(async () => {
      for (let i = 1; i <= 200; i++) {
        const im = new Image();
        im.src =
          i <= 9 ? "/medal" + (i - 1) + ".webp" : "/awards/" + i + ".svg";
        await im.decode();
        if (!im.naturalWidth) return i;
      }
      return true;
    });
    assert.equal(awards, true);
    const tap = (name) =>
      page.getByRole("button", { name, exact: true }).last().tap();
    await tap("Série en cours");
    await page.locator(".runStage .torch").waitFor();
    await tap("Fermer");
    console.log("All 200 award images cached and decoded. Streak OK.");
    await tap("Jouer");
    await page.getByText("501 Classique", { exact: true }).tap();
    await tap("Commencer");
    await tap("Dicter un lancer");
    await page.getByLabel("Zone dictée").fill("triple vingt");
    await page.getByRole("dialog").getByText("T20 · 60 pts").waitFor();
    await tap("Fermer la dictée");
    assert.equal(await page.locator(".pin").count(), 0);
    console.log("Simulated iPhone dictation input and cancel OK.");
    await tap("Dartly Vision");
    await page
      .getByRole("button", { name: "Activer la caméra", exact: true })
      .waitFor();
    await page
      .getByRole("dialog", { name: "Dartly Vision" })
      .evaluate((el) =>
        Promise.all(el.getAnimations().map((anim) => anim.finished)),
      );
    if (process.env.CAPTURE)
      await page.screenshot({ path: process.env.CAPTURE + "/live-vision.png" });
    const simulated = board(),
      first = dart(simulated, geometry(corners).toImage([0, -103]), 25);
    await page.evaluate((b64) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 480;
      const ctx = canvas.getContext("2d");
      window.paintSynthetic = (s) =>
        ctx.putImageData(
          new ImageData(
            Uint8ClampedArray.from(atob(s), (x) => x.charCodeAt(0)),
            480,
            480,
          ),
          0,
          0,
        );
      window.paintSynthetic(b64);
      navigator.mediaDevices.getUserMedia = async () => {
        const stream = canvas.captureStream(10);
        setInterval(() => ctx.fillRect(0, 0, 1, 1), 90);
        window.testTrack = stream.getVideoTracks()[0];
        return stream;
      };
    }, Buffer.from(simulated.data).toString("base64"));
    await tap("Activer la caméra");
    await page
      .locator(".vPreview video")
      .evaluate(
        (video) =>
          new Promise((resolve) => video.requestVideoFrameCallback(resolve)),
      );
    await tap("Détecter");
    await page.getByText(/Anneaux ·/).waitFor();
    await tap("Cible vide et alignée");
    await page.locator('.vStatus[data-stage="ready"]').waitFor();
    await page.evaluate(
      (b64) => window.paintSynthetic(b64),
      Buffer.from(first.data).toString("base64"),
    );
    await page.locator('.vStatus[data-stage="dart"]').waitFor();
    assert.equal(
      await page.locator(".vStatus strong").innerText(),
      "T20 · 60 pts",
    );
    if (process.env.CAPTURE)
      await page.screenshot({
        path: process.env.CAPTURE + "/live-vision-score.png",
      });
    await tap("Analyser le lancer");
    await page.getByText(/À confirmer/).waitFor();
    await tap("Ajouter");
    await tap("Quitter Vision");
    assert.equal(
      await page.evaluate(() => window.testTrack.readyState),
      "ended",
    );
    await page.locator(".darts").getByText("T20", { exact: true }).waitFor();
    console.log(
      "Vision production synthetic feed: T20 + manual board fallback with preserved pending score. Camera closed.",
    );
    const tv = await page.context().newPage();
    tv.on("pageerror", (e) => errors.push(e.message));
    await tv.goto("https://dartly-spk9.netlify.app/#tv");
    await tv.locator(".tvView input").waitFor();
    await tv.close();
    const cricket = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    cricket.on("pageerror", (e) => errors.push(e.message));
    await cricket.goto("https://dartly-spk9.netlify.app/");
    await checkCricket(cricket, "live-cricket");
    await cricket.close();
    const bull = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    bull.on("pageerror", (e) => errors.push(e.message));
    await bull.goto("https://dartly-spk9.netlify.app/");
    await checkBull(bull, "live-");
    await bull.close();
    const daily = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    daily.on("pageerror", (e) => errors.push(e.message));
    await daily.goto("https://dartly-spk9.netlify.app/");
    await checkDailyBull(daily, "live-");
    await daily.close();
    await page.context().setOffline(true);
    await page.reload();
    await page.locator(".streak").waitFor();
    console.log("TV route and offline startup successful.");
  }
  assert.deepEqual(errors, []);
  console.log(
    "Published bundle " +
      script +
      " from " +
      version +
      " verified. Signed out on mobile · private wallet protected · assets and offline cache OK",
  );
} finally {
  await browser.close();
}
