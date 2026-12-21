import { geometry, solve } from "./geometry.js";
import { polar } from "../darts.js";
const fail = () => {
  throw Error(
    "Anneaux introuvables. Centre toute la cible en pleine lumière ou ajuste les quatre repères.",
  );
};
function ellipse(points, x0, y0, r) {
  const rows = Array.from({ length: 5 }, () => Array(6).fill(0));
  for (const [x, y] of points) {
    const u = (x - x0) / r,
      v = (y - y0) / r;
    const f = [u * u, u * v, v * v, u, v, 1];
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 6; k++) rows[j][k] += f[j] * f[k];
  }
  let [a, b, c, d, e] = solve(rows);
  b /= 2;
  const det = a * c - b * b;
  if (det <= 0) fail();
  const h = (b * e - c * d) / (2 * det),
    k = (b * d - a * e) / (2 * det);
  const center = [x0 + h * r, y0 + k * r],
    den = 1 - (d * h + e * k) / 2;
  const root = Math.sqrt(det),
    f = (r * Math.sqrt(den)) / Math.sqrt(a + c + 2 * root) / root;
  const p = (a + root) * f,
    q = b * f,
    s = (c + root) * f,
    area = p * s - q * q;
  if (!Number.isFinite(area) || area < 25) fail();
  // Transform from the fitted ellipse to the unit disc and back.
  const unit = ([x, y]) => [
    (p * (x - center[0]) + q * (y - center[1])) / area,
    (q * (x - center[0]) + s * (y - center[1])) / area,
  ];
  const image = ([u, v]) => [
    center[0] + s * u - q * v,
    center[1] - q * u + p * v,
  ];
  return { unit, image, center };
}
export function automatic({ data, width: w, height: h }) {
  const size = Math.min(w, h),
    mask = new Int8Array(w * h),
    xs = [],
    ys = [];
  for (let i = 0; i < mask.length; i++) {
    const r = data[i * 4],
      g = data[i * 4 + 1],
      b = data[i * 4 + 2];
    const label =
      r > 60 && r > g * 1.35 && r > b * 1.24
        ? 1
        : g > 45 && g > r * 1.22 && g > b * 0.94
          ? -1
          : 0;
    mask[i] = label;
    if (
      label &&
      i % 2 === 0 &&
      Math.abs((i % w) - w / 2) < 0.55 * size &&
      Math.abs(Math.floor(i / w) - h / 2) < 0.55 * size
    ) {
      xs.push(i % w);
      ys.push(Math.floor(i / w));
    }
  }
  if (xs.length < size * 0.6) fail();
  const mid = (a) => {
    a.sort((x, y) => x - y);
    return (
      (a[Math.floor(0.01 * a.length)] + a[Math.floor(0.99 * a.length)]) / 2
    );
  };
  const cx = mid(xs),
    cy = mid(ys),
    r = size * 0.4;
  const at = (x, y) =>
    x >= 0 && y >= 0 && x < w && y < h
      ? mask[Math.floor(y) * w + Math.floor(x)]
      : 0;
  const edges = [];
  for (let angle = 0; angle < 360; angle += 2) {
    const [dx, dy] = polar(1, angle);
    const color = (t) => at(cx + dx * t, cy + dy * t);
    let best = null,
      quality = 0;
    for (let i = Math.floor(r * 0.42); i < 1.38 * r; i++) {
      const label = color(i);
      if (!label) continue;
      let j = i + 1;
      while (j < 1.4 * r && color(j) === label) j++;
      const width = j - i;
      if (width >= Math.max(2, j * 0.014) && width <= j * 0.11) {
        let also = 0;
        for (let t = 0.52; t < 0.73; t += 0.009)
          if (color(j * t) === label) also++;
        const grade = also * 3 + Math.min(width, 10) + j / r;
        if (grade > quality) {
          quality = grade;
          best = [cx + j * dx, cy + j * dy];
        }
      }
      i = j;
    }
    if (best) edges.push(best);
  }
  if (edges.length < 100) fail();
  let fit = ellipse(edges, cx, cy, r);
  for (const limit of [0.23, 0.12, 0.064, 0.035]) {
    const valid = edges.filter(
      (p) => Math.abs(1 - Math.hypot(...fit.unit(p))) < limit,
    );
    if (valid.length < 90) fail();
    fit = ellipse(valid, cx, cy, r);
  }
  const bull = [];
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2)
      if (at(x, y) === 1) {
        const u = fit.unit([x + 0.5, y + 0.5]);
        if (Math.hypot(...u) < 0.31) bull.push(u);
      }
  const avg = (i) => bull.reduce((n, p) => n + p[i], 0) / bull.length;
  const [bx, by] = bull.length >= 5 ? [avg(0), avg(1)] : [0, 0];
  // A disc-preserving projective map moves the origin to the measured bull.
  const k = Math.sqrt(1 - bx * bx - by * by);
  const warp = ([x, y]) => {
    const dot = bx * x + by * y;
    return fit.image([
      (bx + k * x + (bx * dot) / (1 + k)) / (1 + dot),
      (by + k * y + (by * dot) / (1 + k)) / (1 + dot),
    ]);
  };
  // Red 20 is assumed nearest vertical. Identically coloured sectors repeat every 36°.
  let angle = 0,
    score = -Infinity;
  for (let a = -18; a < 18; a += 0.15) {
    let grade = 0;
    for (let j = 0; j < 20; j++)
      for (const r of [103 / 170, 166 / 170])
        for (const offset of [-8.35, -6, 0, 6, 8.35]) {
          const p = warp(polar(r, a + 18 * j + offset));
          grade += at(...p) * (j % 2 ? -1 : 1);
        }
    grade -= Math.abs(a) * 0.1;
    if (grade > score) {
      angle = a;
      score = grade;
    }
  }
  if (score < 88) fail();
  const points = [0, 90, 180, 270].map((a) => warp(polar(1, a + angle)));
  geometry(points);
  return { points, quality: Math.min(1, score / 200), bull: bull.length >= 5 };
}
