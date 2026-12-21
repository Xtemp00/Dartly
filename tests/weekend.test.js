import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { PGlite } from "@electric-sql/pglite";
import { cupSQL, weekendTable, prizesFor } from "../api/weekend.mjs";
import { liveWeekend, checkEntry } from "../src/weekend.js";
import { today } from "../src/game.js";
import { breakdown, awards, picture } from "../src/progress.js";
import { club } from "../api/club.mjs";
import { saveGame } from "../api/scores.mjs";

const sat = today(new Date("2026-03-28T12:00Z"));
const solo = (n, weekend = sat) => ({
  mode: "weekend",
  weekend,
  day: null,
  names: ["A"],
  id: "match-" + weekend + "-" + n,
  turns: Array.from({ length: 5 }, (_, i) => {
    const shots = Array.from({ length: 3 }, (_, j) =>
      i * 3 + j < n ? [0, 0] : [0, 225],
    );
    return { shots, value: shots.filter((p) => p[1] === 0).length * 50 };
  }),
});
test("Weekend opens Saturday and closes Monday, including Paris summer time change", () => {
  for (const [stamp, expected] of [
    ["2026-03-27T22:59Z", null],
    ["2026-03-27T23:00Z", sat],
    ["2026-03-29T21:59Z", sat],
    ["2026-03-29T22:00Z", null],
  ])
    assert.equal(liveWeekend(today(new Date(stamp))), expected);
  assert(checkEntry(solo(5), sat + 1));
  assert(!checkEntry(solo(5), sat + 2));
  assert(!checkEntry({ ...solo(5), mode: "501" }, sat));
  assert(!checkEntry({ ...solo(5), names: ["A", "B"] }, sat));
  assert(!checkEntry({ ...solo(5), weekend: sat - 7 }, sat));
});
test("All 200 medal assets exist, old avatars are stable and only ranked games count in the race", () => {
  assert.equal(awards.length, 200);
  assert.equal(new Set(awards.map((a) => a.name)).size, 200);
  assert.equal(picture(9), "/medal8.webp");
  assert.equal(
    new Set(
      awards.map((a, i) => readFileSync("public" + picture(i + 1), "base64")),
    ).size,
    200,
  );
  const old = breakdown([]);
  assert.equal(old.xp, 0);
  const free = breakdown([solo(15, null)]);
  assert.equal(free.unlocked[2], true);
  assert.equal(free.unlocked[72], false);
  const full = breakdown([solo(15), solo(5)]);
  assert.equal(full.values[73], 1);
  assert.equal(full.unlocked[78], true);
  assert.equal(full.unlocked[79], false);
  const win = breakdown([solo(15), solo(5)], [{ weekend: sat }]);
  assert(win.unlocked[79]);
  assert.equal(win.xp - full.xp, 350);
  const game = {
    mode: "501",
    names: ["A"],
    day: sat,
    created: Date.now(),
    turns: [{ value: 180 }, { value: 180 }, { value: 141, darts: 3 }],
  };
  const stats = breakdown([game]);
  assert(
    stats.unlocked[0] &&
      stats.unlocked[1] &&
      stats.unlocked[4] &&
      stats.unlocked[6] &&
      stats.unlocked[35],
  );
  assert.equal(stats.unlocked[8], false);
  assert.equal(stats.unlocked[46], false);
  const original = breakdown(
    Array.from({ length: 100 }, (_, i) =>
      i === 0 ? solo(5) : { ...game, day: sat - i },
    ),
  );
  assert(original.unlocked.slice(0, 9).every(Boolean));
});
test("SQLite real-time friends leaderboard, ties and permanent settlement", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(`create table matches(uid integer,weekend integer,result integer);
 create table users(id integer,name text);
 create table links(sender integer,receiver integer,accepted integer);
 create table weekend_results(weekend integer,viewer integer,player integer,result integer,place integer,participants integer, primary key(weekend,viewer,player));
 insert into users values(1,'A'),(2,'B'),(3,'C'),(4,'D');
 insert into links values(1,2,1),(3,2,0);
 insert into matches values(1,${sat},100),(1,${sat},350),(2,${sat},350),(3,${sat},500),(4,${sat},300);`);
  const sql = (q, args) =>
    db
      .prepare(q)
      .all(Object.fromEntries(args.map((v, i) => ["$" + (i + 1), v])));
  const dialect = cupSQL(true);
  const table = (day) => weekendTable(sql, { id: 2 }, sat, true, day, dialect);
  const live = await table(sat + 1);
  assert.deepEqual(
    live.rows.map((r) => r.rank),
    [1, 1],
  );
  assert.equal(live.count, 2);
  const final = await table(sat + 2);
  assert.equal(final.final, true);
  assert.equal(sql(dialect.prizes, [1]).length, 1);
  assert.equal(sql(dialect.prizes, [2]).length, 1);
  assert.equal(sql(dialect.prizes, [3]).length, 0);
  db.exec("update links set accepted=1");
  assert.deepEqual(await table(sat + 6), final);
});
test("Postgres validates ranked attempts, rejects forged equipment and freezes private prizes exactly once", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  for (const file of readdirSync("netlify/database/migrations").sort())
    await db.exec(readFileSync("netlify/database/migrations/" + file, "utf8"));
  const sql = async (q, p) => (await db.query(q, p)).rows;
  await sql(
    "insert into dartly.players(nickname,salt,password_hash) values ('Amy','s','h'),('Bea','s','h'),('Clo','s','h'),('Dan','s','h')",
  );
  const a = { id: 1, name: "Amy" },
    b = { id: 2, name: "Bea" },
    c = { id: 3, name: "Clo" };
  await sql("insert into dartly.friends values (1,2,true),(3,1,false)");
  await assert.rejects(weekendTable(sql, null, sat, true));
  await assert.rejects(saveGame(sql, a, solo(10), sat + 2));
  await assert.rejects(
    saveGame(sql, a, { ...solo(10), turns: solo(10).turns.slice(1) }, sat),
  );
  await assert.rejects(
    saveGame(
      sql,
      a,
      { ...solo(10), turns: [{ value: 150 }, ...solo(10).turns.slice(1)] },
      sat,
    ),
  );
  await saveGame(sql, a, solo(5), sat);
  await saveGame(sql, a, solo(10), sat + 1);
  await saveGame(sql, a, solo(2), sat + 1);
  await saveGame(sql, b, solo(8), sat);
  await saveGame(sql, c, solo(14), sat);
  await saveGame(sql, a, solo(15, null), sat);
  assert.equal((await weekendTable(sql, null, sat, false, sat + 1)).count, 3);
  assert.deepEqual(
    (await weekendTable(sql, a, sat, true, sat + 1)).rows.map((r) => r.result),
    [500, 400],
  );
  assert.deepEqual(await prizesFor(sql, 1, sat + 1), []);
  await assert.rejects(club(sql, b, { action: "style", style: { dart: 3 } }));
  assert.equal((await prizesFor(sql, 1, sat + 2)).length, 1);
  assert.equal((await prizesFor(sql, 3, sat + 2)).length, 0);
  await sql("update dartly.friends set accepted=true");
  assert.equal((await weekendTable(sql, a, sat, true, sat + 2)).count, 2);
  await club(sql, a, { action: "style", style: { dart: 3, avatar: 80 } });
  await assert.rejects(
    club(sql, b, { action: "style", style: { avatar: 80 } }),
  );
  await sql("delete from dartly.players where id=2");
  assert.equal((await prizesFor(sql, 1, sat + 5)).length, 1);
});
