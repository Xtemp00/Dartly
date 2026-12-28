import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import {
  division,
  closedBefore,
  epic,
  movement,
  rival,
} from "../src/season.js";
import {
  seasonTable,
  records,
  seasonChests,
  finalize,
} from "../api/seasons.mjs";
import { wallet } from "../api/shop.mjs";
import { breakdown } from "../src/progress.js";
import { DAY } from "../src/game.js";
const day = (iso) => Date.parse(iso) / DAY;
const jan = day("2027-01-01"),
  dec = day("2026-12-01");
test("Seasons preserve the last two catch-up days including across years", () => {
  assert.equal(closedBefore(jan + 1), dec);
  assert.equal(closedBefore(jan + 2), jan);
  assert.equal(closedBefore(day("2028-03-02")), day("2028-02-01"));
  assert.deepEqual([0, 10, 20, 35, 60, 90].map(division), [0, 1, 2, 3, 4, 5]);
  assert.equal(movement(21, 8), "Promotion");
  assert.equal(movement(40, 70), "Relégation");
  assert.equal(epic({ place: 2, total: 11 }), true);
  assert.equal(epic({ place: 2, total: 10 }), false);
  assert.equal(
    rival(
      [
        { id: 1, played: 1, points: 5 },
        { id: 2, played: 7, points: 7 },
        { id: 3, played: 1, points: 3 },
      ],
      1,
    ).id,
    3,
  );
  for (let i = 0; i < 6; i++)
    assert.match(readFileSync("public/season/" + i + ".svg", "utf8"), /<svg/);
});
test("Ranked modes, ties, friend filtering, definitive trophy and epic chest stay consistent", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  for (const name of readdirSync("netlify/database/migrations").sort())
    await db.exec(readFileSync("netlify/database/migrations/" + name, "utf8"));
  const sql = async (q, args) => (await db.query(q, args)).rows;
  await sql(
    `insert into dartly.players(nickname,salt,password_hash,look) select 'Player'||n,'salt','hash','{"prefs":{"feed":false},"vault":{"orders":{},"opened":{}}}'::jsonb from generate_series(1,10)n`,
  );
  await sql("insert into dartly.friends values (1,2,true),(1,3,false)");
  const add = async (id, d, mode, value) =>
    sql(
      "insert into dartly.matches(player,uuid,day,game,result) values ($1,$2,$3,$4,$5)",
      [id, "match-" + d, d, JSON.stringify({ mode }), value],
    );
  for (let id = 1; id <= 10; id++)
    await add(id, jan - 3, "count", id <= 2 ? 400 : 300 - id);
  const tied = await seasonTable(sql, 1, { day: dec }, jan + 1);
  assert.equal(tied.final, false);
  assert.equal(tied.rows[1].place, 1);
  assert.equal(tied.rows[2].points, 2);
  assert.equal(tied.archive.length, 0);
  await add(1, jan - 1, "501", 12);
  await add(3, jan - 1, "501", 13);
  await add(2, jan, "501-full", 9);
  const through = await seasonTable(
    sql,
    1,
    { day: dec, privateTable: true },
    jan + 2,
  );
  assert.equal(through.count, 2);
  assert.equal(through.opponent.id, 2);
  assert.equal(through.rows[0].points, 10);
  assert.equal(through.rows[0].total, 10);
  assert.equal(through.archive[0].place, 1);
  assert.equal(
    (await records(sql, 1, { mode: "501", period: "month" }, jan + 2)).rows[0]
      .id,
    2,
  );
  assert.equal(
    (await records(sql, 1, { mode: "count", privateTable: true }, jan + 2)).rows
      .length,
    2,
  );
  await sql("delete from dartly.players where id=2");
  await finalize(sql, jan + 4);
  const again = await seasonTable(sql, 1, { day: dec }, jan + 4);
  assert.deepEqual(again.archive, through.archive);
  const [p] = await sql("select look from dartly.players where id=1");
  assert.equal(p.look.prefs.feed, false);
  const rewards = seasonChests(p.look);
  assert.deepEqual(rewards, [dec]);
  assert.deepEqual(wallet([], breakdown([]), p.look.vault, rewards).gifts, [
    { ref: "3-" + dec, tier: 3 },
  ]);
  await assert.rejects(seasonTable(sql, 1, { day: dec + 1 }, jan), /inconnue/);
});
import { predictionWindow, raceMode, checkEntry } from "../src/weekend.js";
import { monthStats } from "../src/calendar.js";
import { play } from "../src/game.js";
test("Saturday forecasts close Sunday, formats rotate with separate rankings", () => {
  const sat = 20813;
  assert.equal(predictionWindow(sat, sat - 6), false);
  assert.equal(predictionWindow(sat, sat - 5), true);
  assert.equal(predictionWindow(sat, sat), true);
  assert.equal(predictionWindow(sat, sat + 1), false);
  const throws = {
    names: ["Ada"],
    turns: Array(5).fill({
      shots: [
        [0, -118],
        [0, -118],
        [0, -118],
      ],
      value: 180,
    }),
    day: null,
  };
  for (const [delta, mode, score] of [
    [-7, "weekend", 0],
    [0, "race20", 900],
    [7, "raceTour", 180],
    [14, "weekend", 0],
  ]) {
    const weekend = sat + delta;
    const g = { ...throws, mode, weekend };
    assert.equal(raceMode(weekend), mode);
    assert(checkEntry(g, weekend));
    assert(!checkEntry({ ...g, mode: raceMode(weekend + 7) }, weekend));
    assert.equal(play(g).result, score);
  }
});
test("Calendar awards count catch-up dates and historical improvements once", () => {
  const games = Array.from({ length: 7 }, (_, i) => ({
    mode: "count",
    day: jan - 2 + i,
    names: ["A"],
    turns: Array(8).fill({ value: 50 + i }),
  }));
  const stats = monthStats(
    [...games.toReversed(), games[3]],
    [{ weekend: jan + 1 }],
    jan,
    jan + 30,
  );
  assert.equal(stats.coins, 5 * 50 + 500 + 300);
  assert.equal(stats.records, 5);
  assert(stats.series.has(jan + 4));
});
