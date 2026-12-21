export const wheel = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];
export const radii = [10, 23, 110, 128, 184, 202];
export function polar(r, angle) {
  const a = (angle * Math.PI) / 180;
  return [r * Math.sin(a), -r * Math.cos(a)];
}
export function identify(x, y) {
  const r = Math.hypot(x, y);
  const i = Math.floor(
    (((Math.atan2(x, -y) * 180) / Math.PI + 369) % 360) / 18,
  );
  const band = radii.findIndex((v) => r <= v);
  const n = band < 0 ? 0 : band < 2 ? 25 : wheel[i];
  const k = band === 0 || band === 5 ? 2 : band === 3 ? 3 : 1;
  return {
    x,
    y,
    n,
    k,
    band,
    value: n * k,
    label:
      n === 0
        ? "Raté"
        : n === 25
          ? k === 2
            ? "Bull"
            : "25"
          : (k === 3 ? "T" : k === 2 ? "D" : "S") + n,
  };
}
export const miss = [0, 224];
export function decode(coords) {
  if (
    !Array.isArray(coords) ||
    coords.length !== 2 ||
    !coords.every((n) => Number.isFinite(n) && Math.abs(n) <= 260)
  )
    throw Error("Impact invalide");
  return identify(...coords);
}
export function visit(score, shots, m) {
  if (!Array.isArray(shots) || shots.length > 3) throw Error("Volée invalide");
  let remaining = score,
    bust = false,
    finish = false,
    value = 0;
  for (const coords of shots) {
    if (bust || finish) throw Error("Volée déjà terminée");
    const hit = decode(coords);
    value += hit.value;
    if (m.rounds) {
      remaining += hit.value;
      continue;
    }
    remaining -= hit.value;
    bust =
      remaining < 0 ||
      (!!m.double && (remaining === 1 || (remaining === 0 && hit.k !== 2)));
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
const singles = sequence.map((n) => [n, "S" + n]);
const doubles = indices.map((n) => [2 * n, "D" + n]);
const setup = [
  ...sequence.map((n) => [3 * n, "T" + n]),
  ...singles,
  [25, "25"],
  [50, "Bull"],
  ...doubles,
];
export function checkout(n, darts, double, beginner = false) {
  if (darts <= 0 || n <= 0 || n > 60 * darts) return [];
  const targets = double
    ? [...doubles, [50, "Bull"]]
    : [...singles, ...doubles, [25, "25"], [50, "Bull"], ...setup.slice(0, 20)];
  const ends = new Map([...targets].reverse());
  if (ends.has(n)) return [ends.get(n)];
  // Prefer a broad single before a familiar double for new players.
  if (beginner && double && darts >= 2) {
    for (const [points, label] of doubles) {
      const first = n - points;
      if (first >= 1 && first <= 20) return ["S" + first, label];
    }
  }
  for (const [a, la] of setup) {
    if (darts >= 2 && ends.has(n - a)) return [la, ends.get(n - a)];
  }
  if (darts === 3) {
    for (const [a, la] of setup)
      for (const [b, lb] of setup)
        if (ends.has(n - a - b)) return [la, lb, ends.get(n - a - b)];
  }
  return [];
}
