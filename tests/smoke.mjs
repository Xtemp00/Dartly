import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { once } from "node:events";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server.js", "--preview"], {
  env: {
    ...process.env,
    NODE_ENV: "test",
    PORT: 3717,
    DATA_DIR: mkdtempSync(tmpdir() + "/dartly-"),
  },
});
server.stderr.pipe(process.stderr);
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  const errors = [];
  async function open(width) {
    const p = await browser.newPage({ viewport: { width, height: 820 } });
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    await p.goto("http://127.0.0.1:3717");
    await p.locator("h1").waitFor();
    return p;
  }
  const btn = (p, name) => p.getByRole("button", { name, exact: true }).click();
  const score = async (p, n) => {
    if (await p.locator(".dartboard").count())
      await btn(p, "Clavier et scores rapides");
    for (const v of String(n)) await btn(p, v);
    await btn(p, "Valider");
  };
  const reg = async (p, name) => {
    await btn(p, "Connexion");
    await btn(p, "Créer un compte");
    for (const [i, s] of [
      name,
      name + "@example.com",
      "demo-pass-123",
    ].entries())
      await p.locator("input").nth(i).fill(s);
    await btn(p, "Obtenir mon code");
    await p
      .locator("input[inputmode=numeric]")
      .fill(await p.locator("dialog h3").textContent());
    await btn(p, "Confirmer");
    await p
      .getByRole("button", { name: "Confirmer", exact: true })
      .waitFor({ state: "hidden" });
  };
  const p = await open(390);
  await btn(p, "Relever le défi");
  await p.getByText("Bull à 50 points", { exact: true }).waitFor();
  assert.equal(await p.locator("dialog input[type=checkbox]").count(), 0);
  await btn(p, "Commencer");
  await p.locator(".fullBullBadge").waitFor();
  await score(p, 180);
  await btn(p, "Annuler la dernière volée");
  await score(p, 180);
  await p.reload();
  await p.getByText("Reprendre", { exact: false }).click();
  await p.locator(".fullBullBadge").waitFor();
  await score(p, 180);
  await score(p, 141);
  await btn(p.locator("dialog"), "3");
  await btn(p, "Retour à l’accueil");
  await p.getByText("Défi réussi", { exact: true }).waitFor();
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.guest)[0].mode),
    "501-full",
  );
  console.log("Guest, undo, resume, finish OK");
  const a = await open(1280),
    b = await open(375);
  await reg(a, "Alice");
  await reg(b, "Bob");
  await btn(a, "Amis");
  await a.getByPlaceholder("Pseudo exact").fill("Bob");
  await btn(a, "Ajouter");
  await a.getByText("Demande envoyée").waitFor();
  await btn(b, "Amis");
  await btn(b, "Accepter");
  await b.getByText("Ami", { exact: true }).waitFor();
  console.log("Registration and friends OK");
  await a.reload();
  await a.locator(".pastCard").first().click();
  await btn(a, "Commencer");
  for (let i = 0; i < 8; i++) await score(a, 60);
  await btn(a, "Voir le classement");
  await a.getByText("Alice (toi)").waitFor();
  await btn(b, "Classement");
  await b.locator("select").selectOption({ index: 1 });
  await btn(b.locator("main"), "Amis");
  await b.getByText("480 pts").waitFor();
  await btn(a, "Statistiques");
  await a.locator("button.listItem").first().click();
  await a.getByText("V8").waitFor();
  console.log("Server game, leaderboard, history OK");

  await btn(a, "Fermer");
  await btn(a, "Mon profil");
  await btn(a, "Modifier mon pseudo");
  const nameInput = a.getByLabel("Nouveau pseudo");
  await nameInput.fill("a b");
  await a.getByLabel("Mot de passe actuel").fill("demo-pass-123");
  assert(await a.getByRole("button", { name: "Enregistrer" }).isDisabled());
  await nameInput.fill("bob");
  await btn(a, "Enregistrer");
  await a.getByText("Ce pseudo est déjà utilisé.").waitFor();
  await nameInput.fill("Alice_42");
  await btn(a, "Enregistrer");
  await a.getByText("Pseudo mis à jour.").waitFor();
  await a.locator("dialog h2").filter({ hasText: "Alice_42" }).waitFor();
  await btn(a, "Fermer");
  await a.reload();
  await a.locator(".profile").filter({ hasText: "Alice_42" }).waitFor();
  await btn(b.locator("nav"), "Amis");
  await b.locator(".listItem").filter({ hasText: "Alice_42" }).waitFor();
  await btn(b, "Mon profil");
  await btn(b, "Modifier mon pseudo");
  await b.getByLabel("Nouveau pseudo").fill("Unused");
  await btn(b, "Annuler");
  await b.locator("dialog h2").filter({ hasText: "Bob" }).waitFor();
  await btn(b, "Fermer");
  console.log("Rename, collision, persistence, friend view and cancel OK");
  await btn(b, "Jouer");
  await b.getByText("301 Express").click();
  await btn(b, "Trio");
  await btn(b, "Commencer");
  for (const n of [180, 60, 55, 121]) await score(b, n);
  await btn(b.locator("dialog"), "3");
  await btn(b, "Retour à l’accueil");
  await btn(b, "Mon profil");
  await btn(b, "Déconnexion");
  await btn(b, "Connexion");
  await b.locator("input[type=email]").fill("Bob@example.com");
  await b.locator("input[type=password]").fill("demo-pass-123");
  await btn(b, "Se connecter");
  await b.locator("dialog").waitFor({ state: "hidden" });
  await btn(b, "Statistiques");
  await b.getByText("6 fléchettes").waitFor();
  assert.deepEqual(errors, []);
  console.log("Trio and persistence OK");
  await reg(p, "Charlie");
  await btn(p, "Transférer mes parties");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await btn(p.locator("main"), "Classement");
  await p.getByText("Charlie (toi)").waitFor();
  console.log("Guest transfer OK");
} finally {
  await browser?.close();
  server.kill();
}
