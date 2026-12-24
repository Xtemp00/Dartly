import { test } from "node:test";
import assert from "node:assert/strict";
import { modes, finishes, play, possible } from "../src/game.js";
import {
  decode,
  wheel,
  polar,
  oneDartOuts,
  checkout,
  visit,
} from "../src/darts.js";
import { parseVoice } from "../src/voice.js";

const outer = [0, -17],
  inner = [0, 0];
const variants = ["301", "501", "701"].flatMap((m) => [m, m + "-alt"]);

test("Full Bull covers both rings, including double out, only in the six opt-in variants", () => {
  assert.equal(modes["1001-full"], undefined);
  for (const key of variants) {
    const rules = modes[key + "-full"];
    assert.equal(rules.classic, key);
    assert.equal(rules.double, modes[key].double);
    for (const xy of [
      inner,
      outer,
      parseVoice("simple bull"),
      parseVoice("centre"),
    ]) {
      assert.equal(decode(xy, rules).label, "Bull");
      assert.equal(visit(50, [xy], rules).finish, true);
      assert.equal(visit(25, [xy], rules).bust, true);
    }
    assert.equal(decode(outer, rules).band, 1);
    assert.equal(visit(50, [outer], modes[key]).remaining, 25);
    assert.equal(visit(25, [outer], modes[key]).finish, !rules.double);
    assert.equal(visit(151, [outer, inner, outer], rules).bust, !!rules.double);
    assert.equal(possible(25, rules), true); // S20 + S5
    assert.deepEqual(finishes(key + "-full", 25), [2, 3]);
    assert.deepEqual(finishes(key + "-full", 50), [1, 2, 3]);
  }
});

test("Every highlighted bed finishes in one dart and all winning hits are highlighted", () => {
  const coords = [
    inner,
    outer,
    ...wheel.flatMap((_, i) =>
      [60, 118, 160, 193].map((r) => polar(r, i * 18)),
    ),
  ];
  for (const key of [
    ...variants,
    ...variants.map((v) => v + "-full"),
    "1001",
    "1001-alt",
  ]) {
    const rules = modes[key];
    for (let n = 1; n <= 61; n++) {
      const targets = oneDartOuts(n, rules);
      assert.equal(targets.length > 0, finishes(key, n).includes(1));
      for (const xy of coords) {
        const { n: sector, band } = decode(xy);
        const shown = targets.some(
          (t) => t.n === sector && t.bands.includes(band),
        );
        assert.equal(
          shown,
          visit(n, [xy], rules).finish,
          `${key} remaining ${n}, zone ${sector} band ${band}`,
        );
      }
    }
  }
  assert.deepEqual(
    oneDartOuts(12, modes["301"]).map((o) => o.label),
    ["S12", "D6", "T4"],
  );
  assert.deepEqual(
    oneDartOuts(12, modes["501"]).map((o) => o.label),
    ["D6"],
  );
  for (const mode of ["cricket", "sprint", "bull", "finish"])
    assert.deepEqual(oneDartOuts(12, modes[mode]), []);
});

test("Full Bull routes exclude 25 even for setup shots and respect the keypad", () => {
  for (const key of ["301-full", "301-alt-full"]) {
    const m = modes[key];
    for (let score = 1; score <= 180; score++)
      for (const available of [1, 2, 3]) {
        const route = checkout(score, available, m.double, false, true);
        assert.equal(
          !!route.length,
          finishes(key, score).some((n) => n <= available),
        );
        if (!route.length) continue;
        assert(!route.includes("25"));
        const coords = route.map((label) =>
          label === "Bull"
            ? outer
            : polar(
                { S: 160, D: 193, T: 119 }[label[0]],
                wheel.indexOf(Number(label.slice(1))) * 18,
              ),
        );
        assert(visit(score, coords, m).finish);
      }
  }
});

test("Replaying or undoing an outer Bull respects the saved rules and the active player", () => {
  const game = {
    mode: "301-alt-full",
    names: ["A", "B"],
    turns: [
      { value: 180 },
      { value: 20 },
      { value: 71 },
      { value: 20 },
      { value: 50, darts: 1, shots: [outer] },
    ],
  };
  const won = play(game);
  assert.equal(won.result, 7);
  assert.equal(won.players[1].score, 261);
  assert.throws(() => play({ ...game, mode: "301-alt" }), /incohérents/);
  const resumed = play({ ...game, turns: game.turns.slice(0, -1) });
  assert.equal(resumed.active, 0);
  assert.equal(resumed.players[0].score, 50);
  assert.throws(
    () =>
      play({
        mode: "301-full",
        names: ["A"],
        turns: [{ value: 180 }, { value: 96 }, { value: 25, darts: 1 }],
      }),
    /impossible/,
  );
});
