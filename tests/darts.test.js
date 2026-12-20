import { test } from "node:test";
import assert from "node:assert/strict";
import { wheel, identify, polar, visit, checkout, miss } from "../src/darts.js";
import { play, modes, metric } from "../src/game.js";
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
function hit(n, k = 1) {
  return polar(k === 2 ? 190 : k === 3 ? 119 : 160, wheel.indexOf(n) * 18);
}
function turn(...shots) {
  return { shots, value: shots.reduce((a, s) => a + identify(...s).value, 0) };
}
function run(mode, turns, names = ["Moi"]) {
  return play({ names, mode, turns });
}
test("Practice modes require real hits and enforce win conditions", () => {
  assert.throws(() => run("doubles", [{ value: 3 }]));
  const all = Array.from({ length: 20 }, (_, i) =>
    turn(hit(i + 1, 2), miss, miss),
  );
  assert.equal(run("doubles", all).result, 20);
  assert.equal(run("bob", all).result, 447);
  assert(run("bob", Array(5).fill(turn(miss, miss, miss))).done);
  assert(run("shanghai", [turn(hit(1), hit(1, 2), hit(1, 3))]).done);
  assert.equal(
    run("killer", [turn(hit(20, 2), hit(6, 3))], ["A", "B"]).winners[0].name,
    "A",
  );
  assert.equal(
    run("cricket", [
      turn(hit(20, 3), hit(19, 3), hit(18, 3)),
      turn(hit(17, 3), hit(16, 3), hit(15, 3)),
      turn([0, 0], [0, 16]),
    ]).result,
    8,
  );
  const clock = Array.from({ length: 7 }, (_, i) =>
    turn(
      ...[1, 2, 3]
        .map((n) => n + i * 3)
        .filter((n) => n <= 20)
        .map((n) => hit(n)),
    ),
  );
  assert.equal(run("around", clock).result, 20);
  assert.equal(
    run("finish", [turn(hit(20, 2)), ...Array(9).fill(turn(miss, miss, miss))])
      .result,
    1,
  );
  assert.equal(
    run("weekend", Array(5).fill(turn([0, 0], [0, 16], miss))).result,
    375,
  );
});

test("Cricket scores use darts in solo and points in multiplayer", () => {
  assert.equal(metric("cricket", 8, 1), "8 fléchettes");
  assert.equal(metric("cricket", 18, 2), "18 pts");
  assert.equal(metric("around", 23, 3), "23 fléchettes");
});
