import assert from "node:assert/strict";
import { polar, wheel } from "../src/darts.js";

// Two local players, one visit each. Leave the game unfinished even on production.
export async function checkCricket(page, capture) {
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  const board = page.locator(".dartboard");
  async function hit(n, radius = 119) {
    const box = await board.boundingBox();
    const [x, y] = polar(radius, wheel.indexOf(n) * 18);
    await page.touchscreen.tap(
      box.x + ((x + 250) * box.width) / 500,
      box.y + ((y + 250) * box.height) / 500,
    );
  }
  async function expectZone(n, status) {
    for (const root of [".cricketFace", ".cricket"]) {
      assert.equal(
        await page
          .locator(`${root} [data-zone="${n}"]`)
          .getAttribute("data-status"),
        status,
      );
    }
  }
  await tap("Jouer");
  await page.getByText("Cricket", { exact: true }).tap();
  await tap("Duo");
  await page.getByLabel("Joueur 2", { exact: true }).fill("Sacha");
  await tap("Commencer");
  await board.waitFor();
  await page.waitForTimeout(400);
  assert.equal(await board.locator("[data-status=open]").count(), 7);
  await hit(20);
  await expectZone(20, "score");
  await tap("Fléchette 1 T20");
  await hit(20, 193);
  await expectZone(20, "open");
  await tap("Retirer une fléchette");
  assert.equal(await page.locator(".throwMarks").innerText(), "0 marques");
  await hit(20);
  await hit(19);
  await hit(18, 156);
  await tap("Valider");
  await expectZone(20, "open");
  await hit(20);
  await expectZone(20, "closed");
  await hit(18);
  await hit(17, 193);
  await tap("Valider");
  await expectZone(19, "score");
  await expectZone(20, "closed");
  await expectZone(18, "open");
  await hit(18);
  await expectZone(18, "closed");
  await hit(19, 162);
  await hit(17, 165);
  assert.equal(
    await page.locator(".cricketDart strong").innerText(),
    "+19 pts",
  );
  assert.equal(await page.locator(".throwMarks").innerText(), "3 marques");
  if (process.env.CAPTURE) {
    await page.waitForTimeout(800);
    await page.screenshot({
      path: process.env.CAPTURE + "/" + capture + ".png",
    });
  }
  await tap("Retirer une fléchette");
  await tap("Retirer une fléchette");
  await tap("Retirer une fléchette");
  await expectZone(18, "open");
  await tap("Annuler la dernière volée");
  await tap("Retirer une fléchette");
  await tap("Retirer une fléchette");
  await tap("Retirer une fléchette");
  await expectZone(20, "open");
  console.log("Cricket board, sheet, player switch, correction and undo OK");
}
