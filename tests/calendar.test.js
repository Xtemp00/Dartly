import { test } from "node:test";
import assert from "node:assert/strict";
import { monthGrid, challengeStatus } from "../src/calendar.js";
import { DAY, today } from "../src/game.js";

const d = (value) => Date.parse(value) / DAY;

test("French calendar starts on Monday, includes leap days and fills whole weeks", () => {
  const feb = monthGrid(d("2028-02-13"));
  assert.equal(feb.name, "février");
  assert.equal(feb.cells[0], d("2028-01-31"));
  assert.equal(feb.last, d("2028-02-29"));
  assert.equal(feb.cells.at(-1), d("2028-03-05"));
  assert.equal(monthGrid(d("2027-03-01")).cells.length, 35);
  assert.equal(monthGrid(d("2027-05-01")).cells.length, 42);
  assert.equal(monthGrid(d("2021-02-01")).cells.length, 28);
});

test("Month navigation crosses years and the Paris clock change", () => {
  const dec = monthGrid(d("2026-12-20"));
  const jan = monthGrid(dec.last + 1);
  assert.equal(jan.year, 2027);
  assert.equal(jan.name, "janvier");
  assert.equal(jan.first, d("2027-01-01"));
  assert.equal(monthGrid(jan.first - 1).first, dec.first);
  const march = monthGrid(today(new Date("2027-03-31T21:59:59Z")));
  assert.equal(march.last, d("2027-03-31"));
  assert.equal(
    monthGrid(today(new Date("2027-03-31T22:00:00Z"))).name,
    "avril",
  );
});

test("Availability follows the three Paris dates even across months", () => {
  const day = d("2027-01-01");
  const epoch = day - 12;
  const completed = new Map([
    [day - 2, true],
    [day - 4, true],
  ]);
  const status = (delta) => challengeStatus(day + delta, day, epoch, completed);
  assert.deepEqual([-15, -14, -4, -3, -2, -1, 0, 1].map(status), [
    "before",
    "closed",
    "done",
    "closed",
    "done",
    "catchup",
    "today",
    "future",
  ]);
  completed.set(day, true);
  assert.equal(status(0), "done");
});
