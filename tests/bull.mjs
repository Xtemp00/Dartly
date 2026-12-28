import assert from "node:assert/strict";

// At least one of the three open challenges is always an X01.
export async function checkDailyBull(page, prefix = "") {
  await page.locator(".hero").waitFor();
  const day = page
    .locator(".hero h1, .pastCard h3")
    .filter({ hasText: /MyBeer/ })
    .first();
  const title = await day.textContent();
  if (
    await page
      .locator(".hero h1")
      .filter({ hasText: /MyBeer/ })
      .count()
  )
    await page.getByRole("button", { name: "Relever le défi" }).tap();
  else await day.tap();
  const dialog = page.getByRole("dialog");
  assert.equal(await dialog.locator("h2").textContent(), title);
  await dialog.getByText("Bull à 50 points", { exact: true }).waitFor();
  assert.equal(await dialog.getByRole("checkbox").count(), 0);
  if (process.env.CAPTURE) {
    await page.waitForTimeout(500);
    await page.screenshot({
      path: process.env.CAPTURE + "/" + prefix + "defi-mybeer.png",
    });
  }
  await dialog.getByRole("button", { name: "Commencer" }).tap();
  await page.locator(".fullBullBadge").waitFor();
  const bb = await page.locator(".dartboard").boundingBox();
  await page.touchscreen.tap(
    bb.x + bb.width / 2,
    bb.y + (bb.height * (250 - 17)) / 500,
  );
  await page.getByRole("button", { name: "Fléchette 1 Bull" }).waitFor();
  assert.equal(await page.locator(".throwLine strong").innerText(), "50 pts");
  console.log(
    title,
    "daily challenge, fixed rules and 50 on the outer Bull OK",
  );
}

// Use a clean guest session. No score is submitted, even for the live smoke test.
export async function checkBull(page, prefix = "") {
  const button = (name) => page.getByRole("button", { name, exact: true });
  const tap = (name) => button(name).tap();
  const toggle = page.getByRole("checkbox", { name: "Bull à 50 points" });
  const board = page.locator(".dartboard");
  const snap = async (name) => {
    if (!process.env.CAPTURE) return;
    await page.waitForTimeout(500);
    await page.screenshot({
      path: process.env.CAPTURE + "/" + prefix + name + ".png",
    });
  };
  await tap("Jouer");
  await page.getByText("301 Express", { exact: true }).tap();
  assert.equal(await toggle.isChecked(), false);
  await toggle.check();
  await page
    .getByRole("combobox", { name: "Finition" })
    .selectOption("301-alt");
  assert(await toggle.isChecked());
  await snap("bull-option");
  await tap("Commencer");
  await tap("Clavier et scores rapides");
  await tap("180");
  await tap("Valider");
  await tap("7");
  await tap("1");
  await tap("Valider");
  await tap("Afficher la cible");
  await board.locator('[data-out="Bull"]').waitFor();
  await snap("bull-50");
  const bb = await board.boundingBox();
  // S10 from 50 leaves only D20. Check a correction and a bust as well.
  await page.touchscreen.tap(bb.x + bb.width * 0.793, bb.y + bb.height * 0.595);
  await board.locator('[data-out="D20"]').waitFor();
  await tap("Fléchette 1 S10");
  assert.equal(await board.locator("[data-out]").count(), 0);
  await page.touchscreen.tap(bb.x + bb.width * 0.5, bb.y + bb.height * 0.262);
  await page.getByText("Score dépassé · volée annulée").waitFor();
  assert.equal(await board.locator("[data-out]").count(), 0);
  await tap("Retirer une fléchette");
  await page.touchscreen.tap(
    bb.x + bb.width / 2,
    bb.y + (bb.height * (250 - 17)) / 500,
  );
  await button("Fléchette 1 Bull").waitFor();
  assert.equal(await page.locator(".throwLine strong").innerText(), "50 pts");
  assert.equal(await board.locator("[data-out]").count(), 0);
  assert(await button("Valider").isEnabled());
  await tap("Retirer une fléchette");
  await board.locator('[data-out="Bull"]').waitFor();
  console.log("Full Bull, outer ring checkout and undo OK");
}
