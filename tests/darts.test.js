import { test } from "node:test";
import assert from "node:assert/strict";
import { wheel, identify, polar, visit, checkout, miss } from "../src/darts.js";
import { play, modes } from "../src/game.js";
test("Every sector, ring, bull and miss", () => {
  wheel.forEach((n, i) => {
    for (const [r, m] of [
      [45, 1],
      [119, 3],
      [155, 1],
      [193, 2],
    ]) {
      const hit = identify(...polar(r, i * 18));
      assert.equal(hit.n, n);
      assert.equal(hit.k, m);
    }
  });
  assert.equal(identify(0, 0).value, 50);
  assert.equal(identify(0, -16).value, 25);
  assert.equal(identify(...miss).value, 0);
});
test("Double out accounts for shot order including busts", () => {
  assert(visit(20, [[0, -45]], modes[501]).bust);
  assert(visit(40, [[0, -190]], modes[501]).finish);
  assert(visit(50, [[0, 0]], modes[501]).finish);
  assert.throws(() => visit(40, [[0, -190], miss], modes[501]));
  const g = {
    mode: "501",
    names: ["A"],
    turns: [
      { value: 180 },
      { value: 180 },
      { value: 101 },
      { value: 40, shots: [[0, -190]], darts: 1 },
    ],
  };
  assert.equal(play(g).result, 10);
  g.turns.at(-1).value = 21;
  assert.throws(() => play(g));
});
test("Suggested checkouts use a legal double", () => {
  for (let n = 2; n <= 170; n++) {
    const route = checkout(n, 3, true);
    if ([169, 168, 166, 165, 163, 162, 159].includes(n)) {
      assert.equal(route.length, 0);
      continue;
    }
    assert.match(route.at(-1), /^(D|Bull)/);
    assert.equal(
      route.reduce(
        (sum, s) =>
          sum +
          (s === "Bull"
            ? 50
            : s === "25"
              ? 25
              : Number(s.slice(1)) * { D: 2, T: 3, S: 1 }[s[0]]),
        0,
      ),
      n,
    );
  }
});
