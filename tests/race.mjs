import { chromium } from "playwright";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import { DAY, play } from "../src/game.js";

const server = express().use(express.static("dist")).listen(0, "127.0.0.1");
await once(server, "listening");
const host = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  serviceWorkers: "block",
});
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
const press = (name) => page.getByRole("button", { name, exact: true }).tap();
const snap = async (name) => {
  if (!process.env.CAPTURE) return;
  await page.waitForTimeout(600);
  await page.screenshot({ path: process.env.CAPTURE + "/" + name + ".png" });
};
const day = 20806;
const data = {
  user: { id: 1, name: "Lucie" },
  games: [],
  links: [{ accepted: true, id: 2, name: "Sacha" }],
  prizes: [],
  epoch: day - 30,
  day,
  cloud: true,
};
const dial = page.getByRole("dialog");
let equipped;
try {
  await page.clock.setFixedTime(new Date(day * DAY + 36000000));
  await page.route("**/api/**", async (route) => {
    const uri = new URL(route.request().url());
    if (uri.pathname === "/api/state") return route.fulfill({ json: data });
    if (uri.pathname.startsWith("/api/weekend/")) {
      const rows = [
        { id: 2, name: "Sacha", result: 425 },
        { id: 3, name: "Nina", result: 325 },
      ];
      if (uri.searchParams.get("friends") === "0")
        rows.push({ id: 4, name: "Paul", result: 550 });
      if (data.games.length)
        rows.push({ id: 1, name: "Lucie", result: play(data.games[0]).result });
      rows
        .sort((a, b) => b.result - a.result)
        .forEach((r, i) => (r.rank = i + 1));
      return route.fulfill({
        json: {
          count: rows.length,
          rows,
          weekend: day,
          final: data.day > day + 1,
        },
      });
    }
    if (uri.pathname === "/api/game")
      data.games.push(route.request().postDataJSON());
    if (uri.pathname === "/api/club")
      equipped = route.request().postDataJSON().style;
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto(host);
  await page.locator(".raceCard").waitFor();
  await snap("race-home");
  await press("Série en cours");
  await dial.locator(".torch").waitFor();
  await snap("streak");
  await press("Fermer");
  await page.locator(".raceCard").tap();
  await dial.locator(".raceTable").getByText("Sacha").waitFor();
  await snap("race-live");
  await press("Monde");
  await dial.locator(".raceTable").getByText("Paul").waitFor();
  await press("Entre amis");
  await press("Participer à la course");
  await page.getByText("Course classée").waitFor();
  const board = page.locator(".dartboard");
  await board.waitFor();
  await page.waitForTimeout(500);
  for (let i = 0; i < 5; i++) {
    const box = await board.boundingBox();
    for (let j = 0; j < 3; j++)
      await page.touchscreen.tap(
        box.x + box.width * 0.5,
        box.y + box.height * 0.5,
      );
    await press("Valider");
  }
  await page.getByText("Voir la course").waitFor();
  await page.locator(".recordTag").waitFor();
  assert.equal(await page.locator(".recordTotal").textContent(), "750 pts");
  assert.equal(await page.locator(".impact .board span").count(), 20);
  assert.equal(await page.locator(".fissure path").count(), 9);
  await page.locator(".winningDart").evaluate((img) => img.decode());
  if (process.env.CAPTURE) {
    await page.locator(".impact").evaluate((el) => {
      for (const a of el.getAnimations({ subtree: true })) {
        a.pause();
        a.currentTime = 654;
      }
    });
    await snap("shatter");
    await page
      .locator(".impact")
      .evaluate((el) =>
        el.getAnimations({ subtree: true }).forEach((a) => a.finish()),
      );
    await snap("win");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert(
    parseFloat(
      await page
        .locator(".winningDart")
        .evaluate((el) => getComputedStyle(el).animationDuration),
    ) < 0.001,
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.equal(data.games.length, 1);
  assert.equal(data.games[0].weekend, day);
  assert.equal(play(data.games[0]).result, 750);
  await press("Voir la course");
  await dial.getByText("En tête", { exact: true }).waitFor();
  await snap("race-lead");
  data.day = day + 2;
  data.prizes = [{ weekend: day, result: 750, participants: 3 }];
  await page.clock.setFixedTime(new Date(data.day * DAY + 36000000));
  await page.reload();
  await page.locator(".raceCard").tap();
  await dial.getByText("Victoire entre amis !").waitFor();
  await snap("race-won");
  await press("Équiper les fléchettes");
  await dial.waitFor({ state: "hidden" });
  assert.equal(equipped.dart, 3);
  await page.locator(".level").tap();
  assert.equal(await page.locator(".medalTile").count(), 200);
  await dial
    .getByLabel("Série de succès")
    .selectOption({ label: "Week-end · 6/9" });
  await page.locator(".medalTile img").evaluateAll((imgs) =>
    Promise.all(
      imgs.map((im) => {
        im.loading = "eager";
        return im.decode();
      }),
    ),
  );
  await snap("race-medals");
  await press("Obtenus");
  assert.equal(await page.locator(".medalTile").count(), 6);
  await page.locator(".medalTile.won").first().tap();
  await snap("race-gear");
  await press("Équiper");
  await dial.waitFor({ state: "hidden" });
  assert.equal(equipped.avatar, 73);
  await page.setViewportSize({ width: 1280, height: 915 });
  await page.locator(".level").click();
  await dial.getByLabel("Série de succès").selectOption("6");
  await snap("race-medals-desktop");
  await page.setViewportSize({ width: 320, height: 640 });
  assert.equal(
    await dial.evaluate((d) => d.scrollWidth > d.clientWidth),
    false,
  );
  await press("Fermer");
  await page.locator(".raceCard").tap();
  await dial.getByText("Victoire entre amis !").waitFor();
  assert.equal(
    await dial.evaluate((d) => d.scrollWidth > d.clientWidth),
    false,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Ranked solo race, score, friends/world, prize, filters and equipment OK",
  );
} catch (e) {
  await snap("race-failed");
  console.error((await page.locator("body").innerText()).slice(-800));
  throw e;
} finally {
  await browser.close();
  server.close();
}
