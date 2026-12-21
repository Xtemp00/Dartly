import express from "express";
import { once } from "node:events";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const server = express().use(express.static("dist")).listen(0, "127.0.0.1");
await once(server, "listening");
const host = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
const errors = [];
async function open(iphone) {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    serviceWorkers: "block",
    ...(iphone
      ? {
          userAgent:
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
        }
      : {}),
  });
  page.setDefaultTimeout(7500);
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.on("dialog", (dialog) => {
    errors.push("Unwanted browser prompt");
    dialog.dismiss();
  });
  await page.addInitScript((apple) => {
    window.calls = 0;
    sessionStorage.setItem("voice-ok", "1");
    if (apple) {
      for (const name of ["webkitSpeechRecognition", "SpeechRecognition"])
        Object.defineProperty(window, name, {
          get() {
            window.calls++;
            throw Error("Recognition unavailable");
          },
        });
      Object.defineProperty(window, "speechSynthesis", {
        get() {
          throw Error("Synthesis unavailable");
        },
      });
    } else {
      window.SpeechRecognition = class {
        start() {
          window.calls++;
          window.session = this;
          if (window.broken) throw Error("Device busy");
        }
        abort() {
          this.aborted = true;
        }
      };
    }
  }, iphone);
  await page.route("**/api/**", (route) =>
    route.fulfill({
      json: {
        user: null,
        games: [],
        links: [],
        prizes: [],
        epoch: 20776,
        day: 20806,
        cloud: true,
      },
    }),
  );
  await page.goto(host);
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await tap("Jouer");
  await page.getByText("501 Classique", { exact: true }).tap();
  await tap("Commencer");
  return { page, tap };
}
try {
  const { page, tap } = await open(true);
  await tap("Annonce vocale");
  await tap("Dicter un lancer");
  const field = page.getByLabel("Zone dictée");
  await field.waitFor();
  assert(await field.evaluate((e) => document.activeElement === e));
  await field.fill("je ne sais pas");
  assert(await page.getByText("Confirmer la dictée").isDisabled());
  await field.fill("triple vingt.");
  const dialog = page.getByRole("dialog");
  await dialog.getByText("T20 · 60 pts").waitFor();
  if (process.env.CAPTURE) {
    await page.waitForTimeout(300);
    await page.screenshot({ path: process.env.CAPTURE + "/voice-iphone.png" });
  }
  assert.equal(await page.locator(".pin").count(), 0);
  await tap("Confirmer la dictée");
  await page.locator(".darts").getByText("T20").waitFor();
  await tap("Dicter un lancer");
  await tap("Fermer la dictée");
  await tap("Raté");
  await tap("Raté");
  await tap("Valider");
  await page.getByText("Volée 2", { exact: true }).waitFor();
  await tap("Clavier et scores rapides");
  await tap("Dicter le total");
  await page.getByLabel("Total dicté").fill("cent vingt");
  await tap("Confirmer la dictée");
  assert.equal(await page.locator("output").textContent(), "120");
  assert.equal(await page.evaluate(() => window.calls), 0);
  await page.close();
  const other = await open(false);
  await other.tap("Dicter un lancer");
  await other.page.evaluate(() => window.session.onresult({ results: [] }));
  await other.page.getByText(/Pas sûr/).waitFor();
  await other.tap("Dicter un lancer");
  await other.page.evaluate(() => {
    const report = window.session.onresult;
    report({ results: [[{ transcript: "double seize", confidence: 1 }]] });
    report({ results: [[{ transcript: "triple vingt", confidence: 1 }]] });
  });
  await other.page.locator(".darts").getByText("D16").waitFor();
  assert.equal(await other.page.locator(".pin").count(), 1);
  await other.page.evaluate(() => (window.broken = true));
  await other.tap("Dicter un lancer");
  await other.tap("Passer au clavier");
  await other.page.getByLabel("Zone dictée").fill("bull");
  await other.tap("Confirmer la dictée");
  await other.page.locator(".darts").getByText("Bull").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Simulated iPhone keyboard path, no recognizer access, synthesis failure, recognition errors and duplicate events OK",
  );
} finally {
  await browser.close();
  server.close();
}
