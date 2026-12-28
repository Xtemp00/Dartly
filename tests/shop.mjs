import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { daily, modes } from "../src/game.js";

const server = spawn(process.execPath, ["server.js", "--preview"], {
  env: {
    ...process.env,
    PORT: 3728,
    DATA_DIR: mkdtempSync(tmpdir() + "/shop-"),
    NODE_ENV: "test",
  },
});
server.stderr.pipe(process.stderr);
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    serviceWorkers: "block",
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.setDefaultTimeout(7500);
  const press = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const snap = async (name, delay = 300) => {
    if (!process.env.CAPTURE) return;
    await page.waitForTimeout(delay);
    await page.screenshot({
      path: process.env.CAPTURE + "/shop-" + name + ".png",
    });
  };
  const api = async (route, body, status = 200) => {
    const response = await page.request.fetch(
      "http://127.0.0.1:3728/api/" + route,
      {
        method: body ? "POST" : "GET",
        data: body,
        headers: { "X-Dartly": "1" },
      },
    );
    const data = await response.json();
    assert.equal(response.status(), status, JSON.stringify(data));
    return data;
  };
  try {
    await page.goto("http://127.0.0.1:3728");
    const open = () => page.locator(".shopEntry").click();
    await open();
    await page.locator(".merchCard").first().waitFor();
    assert.equal(await page.locator(".merchCard").count(), 15);
    await api("shop", { owner: 1, action: "buy", id: "dart-4" }, 401);
    await press("Fermer");
    const credentials = {
      email: "shop@example.com",
      name: "Lucie",
      password: "demo-shop-123",
    };
    const { ticket, previewCode } = await api("auth/signup", credentials);
    await api("auth/verify", {
      ticket,
      email: credentials.email,
      code: previewCode,
    });
    const { user, day, epoch } = await api("state");
    await api("shop", { owner: user.id + 1, action: "list" }, 409);
    await api(
      "shop",
      { owner: user.id, action: "buy", id: "dart-4", price: 0 },
      409,
    );
    for (let d = day; d > day - 3; d--) {
      const mode = daily(d, epoch);
      const values = modes[mode].rounds
        ? Array(modes[mode].rounds).fill(60)
        : { 501: [180, 180, 141], 301: [180, 121], 701: [180, 180, 180, 161] }[
            modes[mode].start
          ];
      await api("game", {
        owner: user.id,
        id: "shopday-" + d,
        names: ["Lucie"],
        day: d,
        mode,
        turns: values.map((value) => ({ value, darts: 3 })),
      });
    }
    await page.reload();
    await open();
    await page.locator(".balance").waitFor();
    await snap("phone");
    const cat = page.getByLabel("Catégorie de la boutique");
    await cat.selectOption("theme");
    assert.equal(await page.locator(".merchCard").count(), 10);
    await snap("boards");
    await cat.selectOption("dart");
    await page.getByText("Carbone", { exact: true }).click();
    await snap("detail");
    await page.getByRole("button", { name: /Acheter/ }).click();
    await page.getByText("Dans ton inventaire").waitFor();
    await press("Équiper");
    await page.locator("dialog").waitFor({ state: "hidden" });
    await page.reload();
    assert.equal((await api("state")).look.dart, 4);
    await open();
    await page.locator(".balance").waitFor();
    await page.locator(".shopTabs button").nth(1).click();
    await snap("chests");
    await press("Ouvrir le coffre Bronze");
    await page.locator(".giftCoins").waitFor();
    await snap("opened", 1800);
    await press("Retour");
    await press("Inventaire");
    await page.locator(".merchCard").first().waitFor();
    assert((await page.locator(".merchCard").count()) >= 1);
    await press("Détail des DartCoins");
    await page.getByText("Achats", { exact: true }).waitFor();
    await snap("balance");
    await press("Retour");
    await page.setViewportSize({ width: 1280, height: 940 });
    await snap("desktop");
    await press("Fermer");
    await press("Jouer");
    await page.getByText("501 Classique").click();
    await press("Commencer");
    await page.locator(".dartboard").click();
    await page.locator(".pin image[data-model='4']").waitFor();
    await snap("board", 800);
    assert.deepEqual(errors, []);
    console.log(
      "Storefront, guest preview, purchase, chest, inventory and real scoring board OK",
    );
  } catch (e) {
    await snap("failure");
    console.log((await page.locator("body").innerText()).slice(-800));
    throw e;
  }
} finally {
  await browser?.close();
  server.kill();
}
