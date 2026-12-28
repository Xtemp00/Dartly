import express from "express";
import { PGlite } from "@electric-sql/pglite";
import { readdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { handle } from "../api/handler.mjs";
import assert from "node:assert/strict";
import { once } from "node:events";
import { checkCricket } from "./cricket.mjs";
const db = new PGlite();
for (const file of (await readdir("netlify/database/migrations")).sort())
  await db.exec(await readFile("netlify/database/migrations/" + file, "utf8"));
const app = express();
app.use("/api", express.text({ type: "*/*" }), async (req, res) => {
  const r = await handle(
    new Request("http://127.0.0.1" + req.originalUrl, {
      method: req.method,
      headers: req.headers,
      body: req.body || undefined,
    }),
    { sql: async (q, p) => (await db.query(q, p)).rows, ip: req.ip },
  );
  res
    .status(r.status)
    .set(Object.fromEntries(r.headers))
    .send(await r.text());
});
app.use(express.static("dist"));
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const host = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
});
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
const press = (name) => page.getByRole("button", { name, exact: true }).click();
const snap = async (name) => {
  if (process.env.CAPTURE)
    await page.screenshot({ path: process.env.CAPTURE + "/" + name + ".png" });
};
page.setDefaultTimeout(15000);
try {
  await page.addInitScript(() => {
    sessionStorage.setItem("voice-ok", "1");
    window.SpeechRecognition = class {
      start() {
        setTimeout(
          () =>
            this.onresult?.({
              results: [
                [
                  {
                    transcript: window.testPhrase || "triple vingt",
                    confidence: 0.98,
                  },
                ],
              ],
            }),
          100,
        );
      }
      abort() {}
    };
  });
  await page.goto(host);
  await press("Connexion");
  await press("Créer un compte");
  await page.getByLabel("Pseudo public").fill("Lucie");
  await page.locator("input[type=password]").fill("fictional-pass-12");
  await press("Valider mon inscription");
  await page.getByRole("button", { name: "Mon profil" }).waitFor();
  await press("Jouer");
  await page.getByText("501 Classique").click();
  await press("Commencer");
  const board = page.locator(".dartboard");
  await board.waitFor();
  assert.equal(await page.locator(".cricketFace").count(), 0);
  await page.waitForTimeout(500);
  await press("Mode TV");
  await press("Créer un code privé");
  const code = await page.locator(".pairTv h3").innerText();
  const screen = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  await screen.goto(host + "/#tv=" + code);
  await screen.locator(".tvScores").waitFor();
  assert.equal(await screen.evaluate(() => location.hash), "#tv");
  await press("Fermer");
  await press("Dicter un lancer");
  await page.locator(".pin").waitFor();
  await screen.locator(".tvDarts").getByText("T20").waitFor({ timeout: 9500 });
  if (process.env.CAPTURE)
    await screen.screenshot({ path: process.env.CAPTURE + "/tv16.png" });
  await press("Retirer une fléchette");
  await press("En diffusion");
  await press("Arrêter la diffusion");
  await press("Fermer");
  await screen.getByText(/Diffusion indisponible/).waitFor({ timeout: 10000 });
  await screen.close();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await snap("landscape16");
  const landscape = await board.boundingBox();
  assert(
    landscape.x + landscape.width < 455 &&
      landscape.y + landscape.height <= 390,
  );
  const confirmButton = await page.locator(".arenaBtns .primary").boundingBox();
  assert(confirmButton.y + confirmButton.height <= 390);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  console.log(
    "TV pairing, live read-only frame, simulated speech input and TV shutdown OK",
  );
  const box = await board.boundingBox();
  const tap = (x, y) =>
    page.touchscreen.tap(
      box.x + (box.width * (x + 250)) / 500,
      box.y + (box.height * (y + 250)) / 500,
    );
  await tap(-5, -118);
  await page.locator(".pin").waitFor();
  assert.equal(
    await page
      .locator(".pin")
      .evaluate((el) => getComputedStyle(el).animationName),
    "plant",
  );
  await tap(0, -153);
  await tap(0, 0);
  assert.equal(await page.locator(".landed").count(), 3);
  assert.equal(await page.locator(".ripple").count(), 3);
  await page.getByText("371", { exact: true }).waitFor();
  await page.waitForTimeout(720);
  await snap("phone-board");
  await press("Fléchette 2 S20");
  await tap(5, -118);
  await press("Retirer une fléchette");
  await tap(0, -122);
  await page.getByText("321", { exact: true }).waitFor();
  await press("Valider");
  await page.getByText("Volée 2").waitFor();
  await press("Mettre en pause");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  await page.getByText("Reprendre", { exact: false }).click();
  await press("Clavier et scores rapides");
  await page.evaluate(() => (window.testPhrase = "cent quatre-vingts"));
  await press("Dicter le total");
  await page.locator("output").getByText("180").waitFor();
  await press("Valider");
  for (const n of ["1", "4", "1"]) await press(n);
  await press("Valider");
  await page.locator("dialog").getByText("3", { exact: true }).click();
  await page.getByText("Rejouer").waitFor();
  await press("Partager mon score");
  const card = page.locator(".shareCard img");
  await card.waitFor();
  await page.waitForFunction(
    () => document.querySelector(".shareCard img")?.naturalHeight === 1350,
  );
  await press("Story");
  await page.waitForFunction(
    () => document.querySelector(".shareCard img")?.naturalHeight === 1920,
  );
  await snap("share16");
  await press("Fermer");
  console.log("Offline result cards 1080 × 1350 and 1080 × 1920 OK");
  await page.context().setOffline(false);
  await page.waitForFunction(() => localStorage.getItem("pending-1") === "[]");
  await press("Retour à l’accueil");
  await press("Statistiques");
  await page.locator(".map").waitFor();
  await snap("heat");
  await press("7 jours");
  await page.getByLabel("Secteur de la carte").selectOption("20");
  await page.getByText("3 sur 3", { exact: false }).first().waitFor();
  await press("S’entraîner");
  await page.getByLabel("Anneau").selectOption("3");
  await page.locator(".trainingOptions select").nth(2).selectOption("3");
  await snap("timed-setup");
  await press("Commencer");
  await page.locator(".drillTime").waitFor();
  await page.waitForTimeout(500);
  await snap("timed");
  const field = await page.locator(".dartboard").boundingBox();
  for (let turn = 0; turn < 3; turn++) {
    for (const [x, y] of [
      [0, -119],
      [-48, -150],
      [0, -151],
    ])
      await page.touchscreen.tap(
        field.x + (field.width * (x + 250)) / 500,
        field.y + (field.height * (y + 250)) / 500,
      );
    await press("Valider");
  }
  await page.getByText("Dans les temps", { exact: false }).waitFor();
  await press("Retour à l’accueil");
  await page.reload();
  await press("Statistiques");
  await page.getByText("Précision par zone visée").click();
  await page
    .locator(".recommend")
    .getByText("Triple 20", { exact: true })
    .waitFor();
  await page.locator(".coachPanel").evaluate((el) => el.scrollIntoView());
  await page.waitForTimeout(460);
  await snap("coach");
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator(".mapPanel").evaluate((el) => el.scrollIntoView());
  await snap("heat-touch");
  await page.setViewportSize({ width: 1280, height: 950 });
  await page.locator(".coachPanel").evaluate((el) => el.scrollIntoView());
  await snap("coach-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  console.log(
    "Timed training, advice, heat filter and PostgreSQL drill persistence OK",
  );
  await page.locator(".level").click();
  await snap("medals");
  await page.getByLabel("Série de succès").selectOption("20");
  await page.getByText("Succès secret", { exact: true }).first().waitFor();
  await page.getByLabel("Série de succès").selectOption("17");
  await page.locator(".collection").evaluate((el) => el.scrollIntoView());
  await page.waitForTimeout(300);
  await snap("medals15");
  await press("Fermer");
  await press("Accueil");
  await page.locator(".festivalBanner").click();
  await page.getByRole("progressbar", { name: "Objectif collectif" }).waitFor();
  await page.waitForTimeout(300);
  await snap("festival15");
  for (const size of [
    { width: 320, height: 640 },
    { width: 1280, height: 950 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    assert(
      await page
        .locator(".festivalGifts button b")
        .evaluateAll((items) =>
          items.every((el) => el.clientWidth >= 48 && el.clientHeight < 60),
        ),
    );
    assert(
      await page
        .getByRole("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    if (size.width === 1280) await snap("festival-desktop");
  }
  await press("Fermer");
  await press("Classement");
  await page.locator(".seasonBanner").click();
  await page.getByText("Divisions et récompenses").click();
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll(".divisionShelf img")].filter(
        (img) => img.naturalWidth > 0,
      ).length === 6,
  );
  await page.waitForTimeout(600);
  await snap("season14");
  await press("Records");
  await page.getByLabel("Mode classé").selectOption("count");
  await page.getByText(/Aucun résultat pour cette sélection/).waitFor();
  await press("Trophées");
  await page.getByText("Mes saisons").waitFor();
  await press("Fermer");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Amis" })
    .click();
  await press("Lancer un duel");
  await page.locator("canvas").waitFor();
  await page.waitForFunction(
    () => document.querySelector("canvas").width === 215,
  );
  await snap("qr");
  await press("Fermer");
  await press("Ligues");
  await press("Flamme");
  await page.getByPlaceholder("Nom de ligue").fill("Les amis");
  await press("Créer");
  await page.locator("canvas").waitFor();
  await press("Fermer");
  await page.locator('.leagueTitle img[alt="Flamme"]').waitFor();
  await page.locator(".club").evaluate((el) => el.scrollIntoView());
  await page.waitForTimeout(360);
  await snap("league13");
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await press("Mon profil");
  await page.getByText("Confidentialité et activité").click();
  const status = page.getByRole("checkbox", { name: /Présence en ligne/ });
  assert.equal(await status.isChecked(), false);
  await status.click();
  await page.locator(".privacy input:checked").nth(1).waitFor();
  await snap("privacy13");
  await press("Sécurité et code de secours");
  await press("Mot de passe");
  const fields = page.locator("input[type=password]");
  await fields.nth(0).fill("fictional-pass-12");
  await fields.nth(1).fill("fictional-pass-13");
  await fields.nth(2).fill("fictional-pass-13");
  await press("Modifier mon mot de passe");
  await page.getByText(/Mot de passe modifié/).waitFor();
  await press("Fermer");
  console.log("Club badge, presence opt-in, password rotation OK");
  await checkCricket(page, "cricket");
  // On New Year's Day both catch-up dates are in December.
  const calendar = await browser.newPage({
    viewport: { width: 375, height: 667 },
    hasTouch: true,
    serviceWorkers: "block",
  });
  calendar.on("pageerror", (e) => errors.push(e.message));
  calendar.setDefaultTimeout(12000);
  const day = Date.UTC(2027, 0, 1) / 86400000;
  await calendar.clock.setFixedTime(new Date("2027-01-01T10:00:00Z"));
  await calendar.route("**/api/state", (route) =>
    route.fulfill({
      json: {
        user: null,
        games: [],
        links: [],
        cloud: true,
        day,
        epoch: day - 40,
      },
    }),
  );
  await calendar.route("**/api/ranking/**", (route) =>
    route.fulfill({ json: { rows: [], count: 0 } }),
  );
  await calendar.addInitScript(
    (day) =>
      localStorage.setItem(
        "guest",
        JSON.stringify([
          {
            day: day - 1,
            created: (day - 1) * 86400000,
            id: "example-1",
            names: ["Moi"],
            mode: "count",
            turns: Array(8).fill({ value: 60 }),
          },
        ]),
      ),
    day,
  );
  await calendar.goto(host);
  const dialog = calendar.getByRole("dialog");
  const click = (name) =>
    calendar.getByRole("button", { name, exact: true }).tap();
  await click("Calendrier");
  await dialog.getByText("janvier 2027").waitFor();
  await dialog.getByText("0 défi réussi").waitFor();
  await click("Mois précédent");
  await dialog.getByText("décembre 2026").waitFor();
  await dialog.getByText("1 défi réussi").waitFor();
  await dialog.getByText("Défi réussi · 480 pts").waitFor();
  await dialog.getByRole("button", { name: /30 décembre/ }).tap();
  await click("Rattraper le défi");
  await dialog.getByText("Commencer").waitFor();
  await dialog.getByText("301 MyBeer").waitFor();
  assert.equal(await dialog.getByRole("checkbox").count(), 0);
  await click("Fermer");
  await click("Calendrier");
  await click("Mois suivant");
  await dialog.getByText("février 2027").waitFor();
  assert.equal(await dialog.locator(".calChoice button").count(), 0);
  await click("Aujourd’hui");
  await dialog.locator("[aria-current=date]").focus();
  await calendar.keyboard.press("ArrowLeft");
  await dialog.getByText("Défi réussi · 480 pts").waitFor();
  await click("Mois précédent");
  await click("Voir le classement");
  const picker = calendar.getByLabel("Choisir le défi");
  assert.equal(await picker.inputValue(), String(day - 32));
  await click("Calendrier des défis");
  await dialog.getByText("novembre 2026").waitFor();
  assert.equal(
    await dialog.locator(".calDay[aria-pressed=true]").textContent(),
    "30",
  );
  assert.equal(
    await dialog.evaluate((el) => el.scrollWidth > el.clientWidth),
    false,
  );
  await click("Fermer");
  await picker.selectOption(String(day - 1));
  await click("Affronter mon fantôme");
  await calendar.locator(".shadowScore").waitFor();
  for (let i = 0; i < 3; i++) await click("Raté");
  await click("Valider");
  await calendar.locator(".shadowScore").getByText("-60 pts").waitFor();
  if (process.env.CAPTURE)
    await calendar.screenshot({ path: process.env.CAPTURE + "/ghost13.png" });
  await calendar.close();
  console.log(
    "Calendar navigation, carry-over, scores and archived ranking OK",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Touch input, shot correction, offline finish and sync, heat map, achievements, QR duels, leagues and Cricket OK",
  );
} catch (e) {
  await snap("failed");
  console.log((await page.locator("body").innerText()).slice(-800));
  throw e;
} finally {
  await browser.close();
  server.close();
  await db.close();
}
