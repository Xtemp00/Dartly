import { identify, polar, radii, wheel, miss } from "../darts.js";
// Physical dimensions in millimetres. The manual entry board uses wider hit zones.
export const rings = [6.35, 15.9, 99, 107, 162, 170];
export const directions = [20, 6, 3, 11];
export const anchors = directions.map((_, i) => polar(170, 90 * i));
const cross = ([ax, ay], [bx, by], [cx, cy]) =>
  (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
const bad = () => {
  throw Error(
    "Repères invalides. Replace les quatre points dans le sens horaire.",
  );
};
export function solve(rows) {
  const n = rows.length;
  for (let j = 0; j < n; j++) {
    let k = j;
    for (let i = j + 1; i < n; i++)
      if (Math.abs(rows[i][j]) > Math.abs(rows[k][j])) k = i;
    [rows[k], rows[j]] = [rows[j], rows[k]];
    const pivot = rows[j][j];
    if (!Number.isFinite(pivot) || Math.abs(pivot) < 1e-8) bad();
    for (let i = j; i <= n; i++) rows[j][i] /= pivot;
    for (let i = 0; i < n; i++) {
      if (i === j) continue;
      const f = rows[i][j];
      for (let v = j; v <= n; v++) rows[i][v] -= f * rows[j][v];
    }
  }
  return rows.map((r) => r[n]);
}
function homography(from, to) {
  const h = solve(
    from.flatMap(([x, y], i) => {
      const [u, v] = to[i];
      return [
        [x, y, 1, 0, 0, 0, -u * x, -u * y, u],
        [0, 0, 0, x, y, 1, -v * x, -v * y, v],
      ];
    }),
  );
  return ([x, y]) => {
    const w = h[6] * x + h[7] * y + 1;
    if (Math.abs(w) < 1e-6) bad();
    return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
  };
}
export function geometry(points) {
  if (
    !Array.isArray(points) ||
    points.length !== 4 ||
    !points.every(
      (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite),
    )
  )
    bad();
  const areas = points.map((p, i) =>
    cross(p, points[(i + 1) % 4], points[(i + 2) % 4]),
  );
  if (Math.min(...areas) < 400 || Math.max(...areas) > 4 * Math.min(...areas))
    bad();
  const toImage = homography(anchors, points),
    toBoard = homography(points, anchors);
  const center = toImage([0, 0]);
  const path = (r, start = -9, end = 351, steps = 100) =>
    Array.from({ length: steps + 1 }, (_, i) =>
      toImage(polar(r, start + ((end - start) * i) / steps)),
    );
  return { toImage, toBoard, center, path };
}
export function defaults(w, h) {
  const r = 0.41 * Math.min(w, h);
  return directions.map((_, i) => {
    const [x, y] = polar(r, i * 90);
    return [w / 2 + x, h / 2 + y];
  });
}
export function calibration(points) {
  try {
    return geometry(points);
  } catch {
    return null;
  }
}
function radiusMap(r, from, to) {
  const k = from.findIndex((v) => r <= v);
  if (k === -1)
    return (
      to.at(-1) + Math.min(27, ((r - from.at(-1)) * to.at(-1)) / from.at(-1))
    );
  const u = from[k - 1] || 0,
    v = to[k - 1] || 0;
  return v + ((to[k] - v) * (r - u)) / (from[k] - u);
}
// Invert the art mapping for camera overlays without changing historical touch scores.
export function physical(xy) {
  const [x, y] = xy,
    r = Math.hypot(x, y);
  const scale = r ? radiusMap(r, radii, rings) / r : 0;
  return [x * scale, y * scale];
}
export function locate([x, y]) {
  const r = Math.hypot(x, y);
  if (!Number.isFinite(r)) bad();
  const scale = r ? radiusMap(r, rings, radii) / r : 0;
  const xy = r > 193 ? miss : [x * scale, y * scale];
  const hit = identify(...xy);
  const degrees = (Math.atan2(x, -y) * 180) / Math.PI;
  const wire = (degrees + 369) % 18;
  const margin = Math.min(
    ...rings.map((v) => Math.abs(v - r)),
    r > 15.9 && r < 170
      ? r * Math.sin((Math.min(wire, 18 - wire) * Math.PI) / 180)
      : Infinity,
  );
  const neighbors = new Map();
  for (let i = 0; i < 16; i++) {
    const [dx, dy] = polar(4.5, i * 22.5);
    const p = [x + dx, y + dy],
      rad = Math.hypot(...p),
      s = rad ? radiusMap(rad, rings, radii) / rad : 0;
    const near = p.map((v) => v * s);
    const h = identify(...near);
    if (h.label !== hit.label && !neighbors.has(h.label))
      neighbors.set(h.label, near);
  }
  return {
    xy,
    hit,
    margin,
    neighbors: [...neighbors].map(([label, xy]) => ({ label, xy })),
  };
}
export function rays(grid) {
  return wheel.map((_, i) => [
    grid.toImage(polar(15.9, 18 * i - 9)),
    grid.toImage(polar(170, 18 * i - 9)),
  ]);
}
export function transform(points, { dx = 0, dy = 0, scale = 1, angle = 0 }) {
  const center = geometry(points).center,
    theta = (angle * Math.PI) / 180;
  return points.map(([x, y]) => {
    const a = x - center[0],
      b = y - center[1];
    return [
      center[0] + dx + scale * (a * Math.cos(theta) - b * Math.sin(theta)),
      center[1] + dy + scale * (a * Math.sin(theta) + b * Math.cos(theta)),
    ];
  });
}
