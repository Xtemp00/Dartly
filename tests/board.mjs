import { geometry, locate, rings } from "../src/vision/geometry.js";
export const corners = [
  [236, 55],
  [441, 224],
  [247, 420],
  [53, 248],
];
export function board(points = corners, w = 480, h = 480) {
  const grid = geometry(points),
    data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [u, v] = grid.toBoard([x + 0.5, y + 0.5]);
      const r = Math.hypot(u, v),
        band = rings.findIndex((n) => r <= n);
      const sector = ((Math.atan2(u, -v) * 180) / Math.PI + 369) % 360;
      const dark = Math.floor(sector / 18) % 2 === 0;
      let rgb =
        band === -1
          ? r > 197
            ? [43, 45, 56]
            : [20, 21, 24]
          : [0, 1, 3, 5].includes(band)
            ? (band < 2 ? band === 0 : dark)
              ? [181, 34, 36]
              : [19, 118, 71]
            : dark
              ? [29, 29, 25]
              : [223, 208, 177];
      if (
        rings.some((v) => Math.abs(v - r) < 0.38) ||
        (r > 16 &&
          r < 171 &&
          Math.min(18 - (sector % 18), sector % 18) * r < 20)
      )
        rgb = [133, 139, 145];
      const grain = ((x * 7 + y * 13) % 11) - 5;
      data.set([...rgb.map((n) => n + grain), 255], (y * w + x) * 4);
    }
  return { width: w, height: h, data };
}
export function dart(
  frame,
  start,
  angle = -48,
  length = 75,
  color = [126, 52, 237],
) {
  const { data, width, height } = frame;
  const copy = data.slice();
  const a = (angle * Math.PI) / 180;
  const c = Math.cos(a),
    s = Math.sin(a);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = x - start[0],
        v = y - start[1];
      const t = u * c + v * s,
        d = Math.abs(-u * s + v * c);
      if (t < 0 || t > length) continue;
      const k = t / length;
      if (d < (k < 0.19 ? 1.1 : k < 0.57 ? 3.5 : k < 0.69 ? 1.9 : 10)) {
        copy.set(
          k < 0.19
            ? [12, 11, 14, 255]
            : k < 0.57
              ? [133, 140, 151, 255]
              : [...color, 255],
          (y * width + x) * 4,
        );
      }
    }
  return { ...frame, data: copy };
}
