import { test } from "node:test";
import assert from "node:assert/strict";
import {
  daily,
  resumeChallenge,
  modes,
  finishes,
  play,
  possible,
} from "../src/game.js";
import { awards, breakdown } from "../src/progress.js";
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

test("Daily X01 rotation and catch-ups use MyBeer without changing checkout rules or achievements", () => {
  const epoch = 20807;
  const first = epoch + 8;
  const cycle = [
    "501-full",
    "sprint",
    "701-full",
    "count",
    "301-full",
    "501-full",
    "301-full",
    "count",
  ];
  assert.equal(daily(first - 3, epoch), "501");
  assert.equal(daily(first - 2, epoch), "301-full");
  const games = [];
  for (const [i, expected] of cycle.entries()) {
    const day = first + i,
      mode = daily(day, epoch),
      rule = modes[mode];
    assert.equal(mode, expected);
    if (rule.rounds) {
      assert.equal(decode(outer, rule).value, 25);
      continue;
    }
    assert.equal(!!rule.double, rule.start !== 301);
    const setup = {
      301: [180, 71],
      501: [180, 180, 91],
      701: [180, 180, 180, 111],
    }[rule.start];
    const turns = setup.map((value) => ({ value }));
    const game = {
      mode,
      day,
      names: ["A"],
      created: day * 86400000,
      turns: [...turns, { value: 50, darts: 1, shots: [outer] }],
    };
    assert.equal(play(game).result, turns.length * 3 + 1);
    assert.equal(resumeChallenge(game, epoch), game);
    games.push(game);
  }
  const { values } = breakdown(games);
  for (const key of ["classic", "flash501", "won301", "endurance"])
    assert(values[awards.findIndex((a) => a.key === key)] > 0, key);
});

test("Existing daily throws keep their original value when resuming across the rule change", () => {
  const old = {
    day: 20815,
    mode: "501",
    names: ["A"],
    turns: [{ value: 75, shots: [outer, outer, outer] }],
  };
  const resumed = resumeChallenge(old, 20807);
  assert.equal(resumed.day, null);
  assert.equal(play(resumed).players[0].score, 426);
  assert.equal(old.day, 20815);
  assert.deepEqual(resumeChallenge({ ...old, turns: [] }, 20807), {
    ...old,
    turns: [],
    mode: "501-full",
  });
  const free = { ...old, day: null };
  assert.equal(resumeChallenge(free, 20807), free);
});

test("Full Bull covers both rings, including double out, only in the six Full Bull variants", () => {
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
