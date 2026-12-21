import { test } from "node:test";
import assert from "node:assert/strict";
import { phoneFrame } from "./phone-frame.mjs";
import { board, corners, dart } from "./board.mjs";
import {
  geometry,
  physical,
  locate,
  defaults,
  transform,
  calibration,
} from "../src/vision/geometry.js";
import { automatic } from "../src/vision/calibrate.js";
import { polar, decode, wheel, visit } from "../src/darts.js";

test("Every regulation wire, sector, finish, centre and miss survives projection", () => {
  const grid = geometry(corners);
  for (let i = 0; i < 20; i++)
    for (const [r, m] of [
      [6, 50],
      [6.5, 25],
      [15.8, 25],
      [16, wheel[i]],
      [98.9, wheel[i]],
      [99.1, 3 * wheel[i]],
      [106.9, 3 * wheel[i]],
      [107.1, wheel[i]],
      [161.9, wheel[i]],
      [162.1, 2 * wheel[i]],
      [169.9, 2 * wheel[i]],
      [170.1, 0],
    ]) {
      const point = polar(r, i * 18);
      const answer = locate(grid.toBoard(grid.toImage(point)));
      assert.equal(decode(answer.xy).value, m);
      const back = physical(answer.xy);
      assert(Math.hypot(back[0] - point[0], back[1] - point[1]) < 0.01);
    }
  const wire = locate(polar(103, 8.85));
  assert(wire.margin < 1 && wire.neighbors.some((s) => s.label === "T1"));
  assert(!calibration([corners[0], corners[3], corners[2], corners[1]]));
  assert(!calibration(Array(4).fill([0, 0])));
  assert.deepEqual(transform(corners, { dx: 2, dy: -4 })[0], [238, 51]);
});
test("Automatic double and triple ring calibration on synthetic frontal and tilted boards", () => {
  for (const layout of [
    corners,
    defaults(480, 480),
    [
      [250, 76],
      [397, 230],
      [189, 417],
      [65, 220],
    ],
  ]) {
    const result = automatic(board(layout));
    assert(result.bull && result.quality > 0.91);
    result.points.forEach(([x, y], i) =>
      assert(Math.hypot(x - layout[i][0], y - layout[i][1]) < 2),
    );
  }
  assert.throws(
    () => automatic({ width: 200, height: 200, data: new Uint8Array(160000) }),
    /introuvables/,
  );
});
import { compare, Observer } from "../src/vision/detect.js";
test("One simulated dart on each colour, dark steel tip and wire uncertainty", () => {
  const grid = geometry(corners),
    frame = board();
  for (const [x, y, a] of [
    [0, 0, -30],
    [0, -103, 25],
    [0, -107, 45],
    [100, 15, 170],
    [0, -50, -65],
    [0, -166, 145],
  ]) {
    const pos = grid.toImage([x, y]),
      r = compare(frame, dart(frame, pos, a), grid);
    assert.equal(r.type, "dart");
    assert(Math.hypot(r.point[0] - pos[0], r.point[1] - pos[1]) < 1.5);
    if (y !== -107) assert.equal(r.hit.label, locate([x, y]).hit.label);
    if (y === -107) assert(!r.auto && r.reasons.includes("Près d’un fil"));
    if (x === 0 && y === -103) assert.equal(r.auto, true);
  }
});
test("Stability, transients, duplicates, partial and complete removal, multiple changes, shadows and obstruction", () => {
  const grid = geometry(corners),
    empty = board(),
    observer = new Observer(grid);
  const repeat = (frame, n = 5) => {
    let r;
    for (let i = 0; i < n; i++) r = observer.push(frame);
    return r;
  };
  assert.equal(repeat(empty).type, "ready");
  const a = dart(empty, grid.toImage([0, -103]), 25);
  const b = dart(a, grid.toImage([-65, 55]), -20);
  assert.equal(observer.push(a).type, "wait");
  assert.equal(repeat(empty, 4).type, "bounce");
  assert.equal(repeat(a).type, "dart");
  observer.accept();
  assert.equal(observer.push(a).type, "ready");
  assert.equal(repeat(a).type, "ready");
  assert.equal(repeat(b).type, "dart");
  observer.accept();
  assert.equal(repeat(a).type, "gone");
  observer.remove();
  assert.equal(repeat(a).type, "remove");
  assert.equal(repeat(empty).type, "ready");
  assert(!compare(empty, b, grid).auto);
  const shadow = {
    ...empty,
    data: empty.data.map((v, i) => (i % 4 === 3 ? v : v * 0.86)),
  };
  assert(!compare(empty, shadow, grid).auto);
  const shifted = { ...empty, data: empty.data.slice() };
  shifted.data.set(empty.data.slice(0, -16), 16);
  assert(!compare(empty, shifted, grid).auto);
  const covered = { ...empty, data: new Uint8ClampedArray(empty.data.length) };
  assert.equal(compare(empty, covered, grid).type, "blocked");
  // Even a single obstructed frame between stable images cancels automatic acceptance.
  observer.push(covered);
  const review = repeat(a);
  assert.equal(review.type, "dart");
  assert(!review.auto && review.reasons.includes("Vue interrompue"));
  observer.ignore();
  assert.equal(observer.push(a).type, "ready");
  observer.reset();
  assert.equal(observer.reference, null);
});

test("Vision uses the same early checkout and double bust rules as touch input", () => {
  const grid = geometry(corners);
  const fromImage = (x, y) => locate(grid.toBoard(grid.toImage([x, y]))).xy;
  const double20 = fromImage(0, -166),
    single20 = fromImage(0, -70);
  const mode = { double: true };
  const finish = visit(40, [double20], mode);
  assert(finish.ready && finish.finish && !finish.bust);
  const bust = visit(20, [single20], mode);
  assert(bust.ready && bust.bust && bust.remaining === 20);
  assert.throws(() => visit(41, [double20, single20], mode), /terminée/);
  assert.throws(() => visit(40, [double20, single20], mode), /terminée/);
});

test("A fixed phone reaches ready with grain, light flicker and stabiliser jitter, then proposes the correct triple", () => {
  const grid = geometry(corners),
    empty = board(),
    hit = dart(empty, grid.toImage([0, -103]), 25);
  for (const [grain, shift, stripe] of [
    [0, 0, 0],
    [6, 0, 0],
    [12, 0, 0],
    [18, 0, 3],
    [8, 1, 1],
    [9, 0.3, 2],
    [9, 1.25, 1],
    [14, 2, 2],
  ]) {
    const o = new Observer(grid);
    const simulate = (base, n) =>
      phoneFrame(base, n, {
        grain,
        dx: ((n % 3) - 1) * shift,
        dy: (n % 2) * shift,
        exposure: ((n % 4) - 2) * 3,
        stripe,
      });
    for (let i = 0; i < 16; i++) {
      const observation = o.push(simulate(i < 8 ? empty : hit, i));
      if (i < 8) assert.equal(observation.type, i < 3 ? "wait" : "ready");
      if (i >= 11) {
        assert.equal(
          observation.hit?.label,
          "T20",
          "grain " + grain + " shift " + shift + " frame " + i,
        );
        if (grain >= 18) assert.equal(observation.auto, false);
      }
    }
    o.accept();
    for (let i = 16; i < 20; i++)
      assert.notEqual(
        o.push(simulate(hit, i)).type,
        "dart",
        "duplicate on noisy view",
      );
    o.remove();
    for (let i = 20; i < 28; i++) o.push(simulate(empty, i));
    assert.equal(o.clearing, false);
  }
});
test("Inspection never auto-scores a forced setup or a single frame and never promotes it before confirmation", () => {
  const grid = geometry(corners),
    empty = board(),
    hit = dart(empty, grid.toImage([0, -103]), 25);
  const o = new Observer(grid);
  assert.throws(() => o.inspect(empty), /confirmée/);
  o.captureEmpty(empty);
  assert.equal(o.inspect(empty).type, "clear");
  assert.equal(o.count, 0);
  const r = o.inspect(hit);
  assert.equal(r.hit.label, "T20");
  assert.equal(r.auto, false);
  assert.equal(o.reference, empty);
  assert.equal(o.push(hit).auto, false);
  o.accept();
  assert.equal(o.count, 1);
  assert.equal(o.inspect(hit).type, "clear");
  o.remove();
  assert.throws(() => o.inspect(empty), /confirmée/);
  o.captureEmpty(empty);
  const masked = { ...empty, data: new Uint8ClampedArray(empty.data.length) };
  assert.equal(o.inspect(masked).type, "blocked");
  assert.equal(o.count, 0);
  o.reset();
  assert.equal(o.features, null);
});
