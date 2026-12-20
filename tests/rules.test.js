import { test } from "node:test";
import assert from "node:assert/strict";
import { today, daily, play, possible, finishes, streak } from "../src/game.js";
const names = ["Alice"];
const turns = (...values) =>
  values.map((v) => (typeof v === "number" ? { value: v } : v));
test("Paris day changes and catch-up streak", () => {
  const d = today(new Date("2026-03-29T21:59:59Z"));
  assert.equal(today(new Date("2026-03-29T22:00:00Z")), d + 1);
  assert.deepEqual(
    [d, d - 1, d - 2].map((n) => daily(n, d)),
    ["501", "count", "301"],
  );
  assert.equal(
    streak([{ day: d }, { day: d - 2 }, { day: d - 1 }, { day: d - 4 }], d),
    3,
  );
});
test("unreachable totals and double finishes", () => {
  assert(!possible(179));
  assert(possible(180));
  assert(possible(0));
  assert.deepEqual(finishes("501", 169), []);
  assert.deepEqual(finishes("501", 170), [3]);
  assert.deepEqual(finishes("501", 50), [1, 2, 3]);
  assert.deepEqual(finishes("301", 1), [1, 2, 3]);
});
test("bust, one left, missed double and successful checkout", () => {
  const game = play({
    mode: "501",
    names,
    turns: turns(
      180,
      180,
      101,
      41,
      39,
      { value: 40, miss: true },
      { value: 40, darts: 1 },
    ),
  });
  assert(game.done);
  assert.equal(game.result, 19);
  assert.deepEqual(
    game.history.slice(-4).map((t) => t.points),
    [0, 0, 0, 40],
  );
  assert.throws(() =>
    play({
      mode: "501",
      names,
      turns: turns(180, 180, { value: 141, darts: 2 }),
    }),
  );
});
test("nine dart finish", () => {
  assert.equal(
    play({
      mode: "501",
      names,
      turns: turns(180, 180, { value: 141, darts: 3 }),
    }).result,
    9,
  );
});
test("trio alternates, ends when second player finishes", () => {
  const game = play({
    mode: "301",
    names: ["A", "B", "C"],
    turns: turns(30, 180, 1, 25, { value: 121, darts: 3 }),
  });
  assert.equal(game.winners[0].name, "B");
  assert.equal(game.result, null);
  assert.equal(game.players[2].score, 300);
});
test("Count Up ends after all players complete round eight", () => {
  const input = {
    mode: "count",
    names: ["A", "B"],
    turns: turns(...Array(16).fill(60)),
  };
  assert.equal(play(input).winners.length, 2);
  assert.equal(play(input).result, 480);
  input.turns.push({ value: 60 });
  assert.throws(() => play(input));
  input.turns.splice(-2);
  assert(!play(input).done);
});
