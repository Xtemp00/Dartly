export const wheel = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];
export const radii = [10, 23, 110, 128, 184, 202];
export function polar(r, angle) {
  const a = (angle * Math.PI) / 180;
  return [r * Math.sin(a), -r * Math.cos(a)];
}
export function identify(x, y, rules) {
  const r = Math.hypot(x, y);
  const i = Math.floor(
    (((Math.atan2(x, -y) * 180) / Math.PI + 369) % 360) / 18,
  );
  const band = radii.findIndex((v) => r <= v);
  const n = band < 0 ? 0 : band < 2 ? 25 : wheel[i];
  const k = band === 0 || band === 5 ? 2 : band === 3 ? 3 : 1;
  // Keep the physical multiplier and band for accuracy stats and the impact map.
  const fullBull = rules?.fullBull && n === 25;
  return {
    x,
    y,
    n,
    k,
    band,
    value: fullBull ? 50 : n * k,
    label:
      n === 0
        ? "Raté"
        : n === 25
          ? k === 2 || fullBull
            ? "Bull"
            : "25"
          : (k === 3 ? "T" : k === 2 ? "D" : "S") + n,
  };
}
export const miss = [0, 224];
export function decode(coords, rules) {
  if (
    !Array.isArray(coords) ||
    coords.length !== 2 ||
    !coords.every((n) => Number.isFinite(n) && Math.abs(n) <= 260)
  )
    throw Error("Impact invalide");
  return identify(...coords, rules);
}
export function countsAsDouble(hit, rules) {
  return hit.k === 2 || (hit.n === 25 && rules?.fullBull === true);
}
export function visit(score, shots, m) {
  if (!Array.isArray(shots) || shots.length > 3) throw Error("Volée invalide");
  let remaining = score,
    bust = false,
    finish = false,
    value = 0;
  for (const coords of shots) {
    if (bust || finish) throw Error("Volée déjà terminée");
    const hit = decode(coords, m);
    value += hit.value;
    if (m.rounds) {
      remaining += hit.value;
      continue;
    }
    remaining -= hit.value;
    bust =
      remaining < 0 ||
      (!!m.double &&
        (remaining === 1 || (remaining === 0 && !countsAsDouble(hit, m))));
    finish = !bust && remaining === 0;
  }
  return {
    value,
    bust,
    finish,
    remaining: bust ? score : remaining,
    ready: finish || bust || shots.length === 3,
  };
}
const sequence = [
  20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1,
];
const indices = [
  16,
  20,
  18,
  12,
  10,
  8,
  4,
  2,
  1,
  ...sequence.filter((n) => ![16, 20, 18, 12, 10, 8, 4, 2, 1].includes(n)),
];
const singles = sequence.map((n) => ({
  n,
  value: n,
  label: "S" + n,
  bands: [2, 4],
}));
const triples = sequence.map((n) => ({
  n,
  value: 3 * n,
  label: "T" + n,
  bands: [3],
}));
const doubles = indices.map((n) => ({
  n,
  value: 2 * n,
  label: "D" + n,
  bands: [5],
}));

// Use the same beds for the on-board highlights, checkout routes and keypad.
function makeBeds(fullBull) {
  const bull = {
    n: 25,
    value: 50,
    label: "Bull",
    bands: fullBull ? [0, 1] : [0],
  };
  const outer = fullBull ? [] : [{ n: 25, value: 25, label: "25", bands: [1] }];
  return {
    setup: [...triples, ...singles, ...outer, bull, ...doubles],
    double: [...doubles, bull],
    free: [...singles, ...doubles, ...outer, bull, ...triples],
  };
}
const standard = makeBeds(false);
const full = makeBeds(true);
export function finishBeds({ double, fullBull }) {
  const beds = fullBull ? full : standard;
  return double ? beds.double : beds.free;
}
export function oneDartOuts(remaining, rules) {
  if (remaining < 1 || remaining > 60 || rules.rounds || rules.precise)
    return [];
  return finishBeds(rules).filter((bed) => bed.value === remaining);
}
export function checkout(n, darts, double, beginner = false, fullBull = false) {
  if (darts <= 0 || n <= 0 || n > 60 * darts) return [];
  const { setup } = fullBull ? full : standard;
  const ends = new Map(
    finishBeds({ double, fullBull })
      .map(({ value, label }) => [value, label])
      .reverse(),
  );
  if (ends.has(n)) return [ends.get(n)];
  // Prefer a broad single before a familiar double for new players.
  if (beginner && double && darts >= 2) {
    for (const { value: points, label } of doubles) {
      const first = n - points;
      if (first >= 1 && first <= 20) return ["S" + first, label];
    }
  }
  for (const { value: a, label: la } of setup) {
    if (darts >= 2 && ends.has(n - a)) return [la, ends.get(n - a)];
  }
  if (darts === 3) {
    for (const { value: a, label: la } of setup)
      for (const { value: b, label: lb } of setup)
        if (ends.has(n - a - b)) return [la, lb, ends.get(n - a - b)];
  }
  return [];
}
