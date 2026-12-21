import { test } from "node:test";
import assert from "node:assert/strict";
import { breakdown, awards } from "../src/progress.js";
import { picture, achievements } from "../src/achievements.js";
import { eventAt, doubleXp, eventRewards, festivals } from "../src/events.js";
import { verifyStyle } from "../api/shop.mjs";
import { DAY } from "../src/game.js";
import { polar, wheel } from "../src/darts.js";
import { existsSync } from "node:fs";
const date = (s) => Date.parse(s) / DAY;
const dec = date("2026-12-01");
const g = {
  mode: "count",
  day: dec,
  names: ["A"],
  created: dec * DAY + 5 * 3600000,
  turns: Array(8).fill({ value: 26 }),
};
const earned = (stats, key) =>
  stats.unlocked[awards.findIndex((a) => a.key === key)];
test("All 200 counters keep explicit targets and five tiers. Secrets require real evidence", () => {
  assert.equal(awards.filter((a) => a.secret).length, 9);
  assert.equal(new Set(awards.map((a) => a.rarity)).size, 5);
  assert.equal(awards[80].name, "Dynastie");
  const full = {};
  for (const a of awards) {
    assert(a.goal > 0 && a.key && a.desc && a.name);
    full[a.key] = Math.max(a.goal, full[a.key] || 0);
  }
  assert(achievements(full).unlocked.every(Boolean));
  const a = breakdown([g]);
  assert(earned(a, "dawn"));
  assert(!earned(a, "breakfast"));
  const hit = (n) => polar(150, wheel.indexOf(n) * 18);
  const b = breakdown([
    {
      ...g,
      turns: [
        { value: 26, shots: [hit(5), hit(1), hit(20)] },
        ...g.turns.slice(1),
      ],
    },
  ]);
  assert(earned(b, "breakfast"));
  assert(!earned(b, "steps"));
  assert(!earned(b, "duels"));
  assert(earned(breakdown([{ ...g, day: null, duel: "secret" }]), "duels"));
});
test("Missing aim and typed scores cannot trigger a precision award", () => {
  const turns = [{ value: 180 }, { value: 180 }, { value: 141, darts: 3 }];
  const stats = breakdown([
    { mode: "501", names: ["A"], created: 1000, day: null, turns },
  ]);
  assert(earned(stats, "flash501"));
  assert(!earned(stats, "perfectDrill"));
  assert(!earned(stats, "d1"));
  const focus = {
    mode: "focus",
    day: null,
    names: ["A"],
    drill: { rounds: 5, n: 20, k: 3, seconds: 0 },
    turns: Array(5).fill({ value: 180, shots: Array(3).fill([0, -118]) }),
  };
  assert(earned(breakdown([focus]), "perfectDrill"));
});
test("Seasonal windows anchor in Paris. Earned avatars and XP are derived from distinct dated challenges", () => {
  assert.equal(eventAt(dec + 23).key, "advent");
  assert.equal(eventAt(dec + 24).key, "winter");
  assert.equal(eventAt(date("2027-10-31")).key, "spirits");
  assert.equal(eventAt(date("2027-03-17")).key, "clover");
  assert.equal(eventAt(date("2027-04-04")).key, "circuit");
  assert(doubleXp(dec + 4) && doubleXp(dec + 5));
  assert(!doubleXp(dec + 6));
  assert(!doubleXp(date("2026-11-01")));
  assert.equal(eventRewards([dec + 4, dec + 4]).bonus, 75);
  for (const e of festivals)
    for (const [id] of e.rewards) assert(existsSync("public" + picture(id)));
  const info = breakdown([g]);
  assert.equal(verifyStyle({ avatar: 205 }, info, []).avatar, 205);
  assert.throws(() => verifyStyle({ avatar: 206 }, info, []));
  assert.equal(
    verifyStyle(
      { avatar: 206 },
      breakdown(Array.from({ length: 5 }, (_, i) => ({ ...g, day: dec + i }))),
      [],
    ).avatar,
    206,
  );
  assert.throws(() => verifyStyle({ avatar: 211 }, info, []));
  assert.deepEqual(
    eventRewards([dec + 21, dec + 22, dec + 23, dec + 365, dec + 366]).items,
    [205],
  );
});
