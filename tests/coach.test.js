import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, periods, prescription } from "../src/coach.js";
import { play, today, DAY } from "../src/game.js";
import { decode, checkout, miss, polar, wheel } from "../src/darts.js";
import { saveGame } from "../api/scores.mjs";
const dart = (n, k = 1) =>
  polar(k === 3 ? 118 : k === 2 ? 190 : 155, wheel.indexOf(n) * 18);
const turn = (...shots) => ({
  shots,
  value: shots.reduce((s, xy) => s + decode(xy).value, 0),
});
const drill = { n: 20, k: 3, rounds: 3, seconds: 0 };
const game = {
  mode: "focus",
  day: null,
  names: ["A"],
  drill,
  id: "test-aim",
  turns: Array(3).fill(turn(dart(20, 3), dart(5), miss)),
};
const timed = {
  ...game,
  mode: "timed",
  drill: { ...drill, seconds: 60 },
  turns: game.turns.map((t, i) => ({ ...t, elapsed: 20 + i * 24 })),
};
test("Timed and custom training validate the declared aim, duration, and real scoring", async () => {
  assert.equal(play(game).result, 3);
  assert.equal(play(timed).elapsed, 68);
  assert.throws(() => play({ ...timed, names: ["A", "B"] }));
  for (const other of [
    { rounds: 1 },
    { n: 0 },
    { n: 25, k: 3 },
    { k: 4 },
    { seconds: 60 },
    { unknown: 1 },
  ])
    assert.throws(() => play({ ...game, drill: { ...drill, ...other } }));
  assert.throws(() => play({ ...timed, turns: timed.turns.toReversed() }));
  assert.throws(() => play({ ...game, turns: [turn(dart(20))] }));
  let stored;
  await saveGame(
    async (q, args) => {
      stored = JSON.parse(args[4]);
      return [{ uuid: args[1] }];
    },
    { id: 1, name: "Lucie" },
    timed,
  );
  assert.deepEqual(stored.drill, timed.drill);
  assert.equal(play(stored).elapsed, 68);
  assert.equal(stored.names[0], "Lucie");
});
test("Tour of triples, bull, 1001 and accessible double-out routes", () => {
  const solo = (mode, turns) => play({ mode, turns, names: ["A"] });
  assert.equal(
    solo(
      "triples",
      Array.from({ length: 20 }, (_, i) => turn(dart(20 - i, 3), miss, miss)),
    ).result,
    20,
  );
  assert.equal(
    solo("bull", Array(10).fill(turn([0, 0], [0, 17], miss))).result,
    30,
  );
  assert.equal(
    solo("1001", [...Array(5).fill({ value: 180 }), { value: 101, darts: 3 }])
      .result,
    18,
  );
  assert.deepEqual(checkout(52, 2, true, true), ["S20", "D16"]);
});
test("Aggregate visits never count as localised darts or as intended targets", () => {
  const stats = analyze([game]);
  assert.equal(stats.precision, 33.3);
  assert.equal(stats.missed, 33.3);
  assert.equal(stats.aimed[0].drift[0], "5");
  assert.equal(stats.aimed[0].total, 9);
  assert(stats.aimed[0].spread > 0);
  assert.equal(prescription(stats).drill.k, 3);
  const totals = {
    mode: "501",
    names: ["A"],
    turns: [{ value: 180 }, { value: 180 }, { value: 141, darts: 3 }],
  };
  const summary = analyze([totals]);
  assert.equal(summary.precision, null);
  assert.equal(summary.hits.length, 0);
  assert.equal(summary.finish, 100);
  assert.equal(summary.average, 55.67);
  assert.equal(summary.perTurn, 167);
  const match = {
    mode: "count",
    names: ["A"],
    turns: Array(8).fill(turn(dart(20, 3), dart(20, 3), miss)),
  };
  assert.equal(analyze([match]).aimedTotal, 0);
  assert.equal(analyze([match]).triples, 66.7);
});
test("Period comparison uses adjacent Paris dates without overlap", () => {
  const day = today(new Date("2026-03-30T12:00Z"));
  const dated = [0, 6, 7, 13, 14].map((age) => ({
    ...game,
    created: (day - age) * DAY + 36000000,
  }));
  const { now, previous } = periods(dated, day, 7);
  assert.deepEqual(now, dated.slice(0, 2));
  assert.deepEqual(previous, dated.slice(2, 4));
});
test("Open and double finishes retain distinct rules and cannot replace a ranked score", async () => {
  const line = {
    mode: "301",
    names: ["A"],
    turns: [{ value: 180 }, { value: 120 }, { value: 1, darts: 1 }],
  };
  assert.equal(play(line).result, 7);
  const strict = play({ ...line, mode: "301-alt" });
  assert.equal(strict.history[1].bust, true);
  assert.equal(strict.done, false);
  const open = {
    ...line,
    id: "free-open",
    mode: "501-alt",
    turns: [
      { value: 180 },
      { value: 180 },
      { value: 140 },
      { value: 1, darts: 1 },
    ],
  };
  assert.equal(play(open).result, 10);
  assert.equal(play({ ...open, mode: "501" }).done, false);
  await assert.rejects(
    saveGame(null, { id: 1 }, { ...open, day: today() }),
    /expiré/,
  );
});
