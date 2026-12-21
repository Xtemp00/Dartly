import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { shop, transact, wallet } from "../api/shop.mjs";
import { breakdown } from "../src/progress.js";
import { club } from "../api/club.mjs";
import { catalog } from "../src/catalog.js";
import { income } from "../src/rewards.js";
const match = (day) => ({
  day,
  names: ["A"],
  mode: "301",
  created: Date.now(),
  turns: [{ value: 180 }, { value: 121, darts: 3 }],
});
const week = Array.from({ length: 7 }, (_, i) => match(20800 + i));
test("Retroactive credits, catch-up, chest eligibility and duplicated gifts", () => {
  assert.equal(new Set(catalog.map((i) => i.id)).size, catalog.length);
  const prizes = [{ weekend: 20806 }];
  const info = breakdown(week, prizes);
  const earned = income(week, info);
  assert.equal(
    earned.coins,
    350 + 300 + 500 + 100 * info.unlocked.filter(Boolean).length,
  );
  assert.equal(income([...week, week[0]], info).coins, earned.coins);
  assert.equal(
    income(
      week.filter((_, i) => i !== 3),
      info,
    ).entries[3][1],
    0,
  );
  assert.equal(
    income(
      Array.from({ length: 14 }, (_, i) => match(20800 + i)),
      info,
    ).entries[3][1],
    2,
  );
  assert.deepEqual(
    wallet(week, info).gifts.map((g) => g.tier),
    [0, 0, 1, 2],
  );
  const data = { games: week, prizes, look: {} };
  const action = { action: "open", id: "0-3" };
  assert.throws(() => transact(data, { ...action, id: "0-9" }));
  assert.throws(() => transact(data, { ...action, id: "__proto__" }));
  const first = transact(data, action, () => 0);
  data.look = first.next;
  assert.equal(first.result.receipt.duplicate, false);
  const replay = transact(data, action, () => 1);
  assert.deepEqual(replay.result, first.result);
  const dup = transact(data, { ...action, id: "0-6" }, () => 0);
  assert(dup.result.receipt.duplicate);
  assert(dup.result.receipt.bonus > first.result.receipt.bonus);
  assert.equal(dup.result.shop.owned.length, 1);
});
test("Concurrent cloud purchases are atomic and private, old wardrobe edits preserve receipts", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  for (const name of readdirSync("netlify/database/migrations").sort())
    await db.exec(readFileSync("netlify/database/migrations/" + name, "utf8"));
  const sql = async (q, p) => (await db.query(q, p)).rows;
  await sql(
    "insert into dartly.players(nickname,salt,password_hash,public_stats) values ('Amy','s','h',true),('Bea','s','h',true)",
  );
  const buy = (id) =>
    shop(sql, 1, { action: "buy", id, balance: 9999, cost: 0 });
  await assert.rejects(buy("dart-4"), /insuffisant/);
  await assert.rejects(buy("dart-3"), /inconnu/);
  await assert.rejects(shop(sql, 1, { action: "style", style: { dart: 4 } }));
  const simple = {
    day: null,
    mode: "count",
    names: ["Amy"],
    created: Date.now(),
    turns: Array(8).fill({ value: 3 }),
  };
  await sql(
    "insert into dartly.matches(player,uuid,game) values (1,'testgame',$1)",
    [JSON.stringify(simple)],
  );
  const list = () => shop(sql, 1, { action: "list" });
  const before = await list();
  assert.equal(before.shop.balance, 100);
  await Promise.allSettled([buy("dart-4"), buy("dart-4"), buy("dart-5")]);
  const { shop: account } = await list();
  assert.equal(account.balance, 0);
  assert.equal(account.spent, 100);
  assert.equal(account.owned.length, 1);
  const value = Number(account.owned[0].split("-")[1]);
  await club(
    sql,
    { id: 1 },
    { action: "style", style: { dart: value, vault: {} } },
  );
  const after = await list();
  assert.equal(after.look.dart, value);
  assert.deepEqual(after.shop, account);
  const profile = await club(sql, { id: 2 }, { action: "profile", other: 1 });
  assert.equal(profile.look.dart, value);
  assert.equal(profile.look.vault, undefined);
  assert.equal((await shop(sql, 2, { action: "list" })).shop.owned.length, 0);
  for (const g of week)
    await sql(
      "insert into dartly.matches(player,uuid,day,game) values (1,$1,$2,$3)",
      ["game" + g.day, g.day, JSON.stringify(g)],
    );
  const open = () => shop(sql, 1, { action: "open", id: "0-3" });
  const [a, b] = await Promise.all([open(), open()]);
  assert.deepEqual(a, b);
  assert.equal((await list()).shop.extras, a.receipt.bonus);
});
