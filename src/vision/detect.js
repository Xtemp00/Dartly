import { locate } from "./geometry.js";
const clip = (x, min, max) => Math.max(min, Math.min(x, max));
const distance = (a, b, i, offset) =>
  Math.max(
    Math.abs(a[i] - b[i] - offset),
    Math.abs(a[i + 1] - b[i + 1] - offset),
    Math.abs(a[i + 2] - b[i + 2] - offset),
  );
// Sample exposure and global camera motion before interpreting a local change.
export function stability(before, frame) {
  const { data: a, width, height } = before,
    b = frame.data;
  if (width !== frame.width || height !== frame.height) return { moved: true };
  let sum = 0,
    n = 0;
  const step = Math.max(2, Math.floor(Math.min(width, height) / 100));
  for (let y = 2; y < height; y += step)
    for (let x = 2; x < width; x += step) {
      const i = (y * width + x) * 4;
      n++;
      sum += b[i + 1] - a[i + 1];
    }
  const offset = Math.round(sum / n);
  let changed = 0,
    scatter = 0;
  for (let y = 2; y < height; y += step)
    for (let x = 2; x < width; x += step) {
      const i = (y * width + x) * 4,
        d = distance(b, a, i, offset);
      if (d > 33) changed++;
      scatter += Math.min(50, d);
    }
  return {
    offset,
    ratio: changed / n,
    noise: scatter / n,
    moved: Math.abs(offset) > 38 || changed / n > 0.05 || scatter / n > 17,
  };
}
function region(grid, width, height) {
  const points = grid.path(207),
    xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  return [
    Math.max(2, Math.floor(Math.min(...xs))),
    Math.max(2, Math.floor(Math.min(...ys))),
    Math.min(width - 3, Math.ceil(Math.max(...xs))),
    Math.min(height - 3, Math.ceil(Math.max(...ys))),
  ];
}
// Extract connected foreground components, bridging short breaks across the board's wires.
function components(mask, w, h, minimum) {
  const parts = [],
    queue = [];
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] !== 1) continue;
    queue.length = 0;
    queue.push(i);
    mask[i] = 2;
    for (let p = 0; p < queue.length; p++) {
      const k = queue[p],
        x = k % w,
        y = Math.floor(k / w);
      for (let v = Math.max(0, y - 2); v <= Math.min(h - 1, y + 2); v++)
        for (let u = Math.max(0, x - 2); u <= Math.min(w - 1, x + 2); u++) {
          const j = v * w + u;
          if (mask[j] === 1) {
            mask[j] = 2;
            queue.push(j);
          }
        }
    }
    if (queue.length >= minimum) parts.push(queue.slice());
  }
  return parts.sort((a, b) => b.length - a.length);
}
function profile(part, w) {
  let x = 0,
    y = 0;
  const samples = part.map((p) => {
    const a = p % w,
      b = Math.floor(p / w);
    x += a;
    y += b;
    return [a, b];
  });
  x /= samples.length;
  y /= samples.length;
  let xx = 0,
    xy = 0,
    yy = 0;
  for (const [a, b] of samples) {
    xx += (a - x) ** 2;
    yy += (b - y) ** 2;
    xy += (a - x) * (b - y);
  }
  const theta = 0.5 * Math.atan2(2 * xy, xx - yy),
    c = Math.cos(theta),
    s = Math.sin(theta);
  const along = samples.map(([a, b]) => (a - x) * c + (b - y) * s);
  let lo = Infinity,
    hi = -Infinity;
  for (const v of along) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const length = hi - lo;
  const end = (from, dir) => {
    let mass = 0,
      tip = 0,
      spread = 0,
      n = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = (along[i] - from) * dir;
      if (t > length * 0.29) continue;
      mass++;
      if (t > Math.max(2, length * 0.085)) continue;
      const [a, b] = samples[i],
        lateral = -(a - x) * s + (b - y) * c;
      tip += lateral;
      spread += lateral * lateral;
      n++;
    }
    const side = tip / n;
    return {
      axis: [-dir * c, -dir * s],
      mass,
      width: Math.sqrt(Math.max(0, spread / n - side * side)),
      point: [x + from * c - side * s, y + from * s + side * c],
    };
  };
  const [head, tail] = [end(lo, 1), end(hi, -1)].sort(
    (a, b) => a.mass - b.mass,
  );
  const across = Math.sqrt(
    Math.max(
      0,
      ((xx + yy - Math.hypot(xx - yy, 2 * xy)) * 0.5) / samples.length,
    ),
  );
  return {
    point: head.point,
    axis: head.axis,
    length,
    aspect: length / Math.max(1, across * 3.46),
    taper: tail.mass / Math.max(1, head.mass),
    tipWidth: head.width,
    tailWidth: tail.width,
  };
}
// A steel tip can be much darker than the barrel but only just darker than black sisal.
// Follow the axis with a lower local threshold, requiring a continuous, narrow line.
function refineTip(feature, source, frame, drift) {
  const { width: w, height: h, data } = frame;
  const {
    point: [x, y],
    axis: [dx, dy],
    length,
  } = feature;
  const limit = Math.ceil(length * 0.45);
  let last = 0,
    lateral = 0,
    broken = 0;
  for (let t = 1; t <= limit; t++) {
    let n = 0,
      side = 0;
    for (let d = -3; d <= 3; d++) {
      const u = Math.round(x + t * dx - d * dy),
        v = Math.round(y + t * dy + d * dx);
      if (u < 0 || u >= w || v < 0 || v >= h) continue;
      const i = 4 * (u + w * v);
      const delta = Math.abs(
        (data[i] +
          data[i + 1] +
          data[i + 2] -
          (source[i] + source[i + 1] + source[i + 2])) /
          3 -
          drift.offset,
      );
      if (delta > Math.max(10, drift.noise * 2.7)) {
        side += d;
        n++;
      }
    }
    if (!n || n > 5 || Math.abs(side / n) > 2.1) {
      if (++broken === 2) break;
      continue;
    }
    broken = 0;
    last = t;
    lateral = side / n;
  }
  if (last < 3) return 0;
  feature.point = [x + last * dx - lateral * dy, y + last * dy + lateral * dx];
  return last;
}
function removed(clean, reference, frame, part) {
  let matches = 0;
  for (const p of part) {
    const i = p * 4;
    if (
      distance(clean.data, reference.data, i, 0) > 31 &&
      distance(clean.data, frame.data, i, 0) < 19
    )
      matches++;
  }
  return matches > part.length * 0.52;
}
export function compare(before, frame, grid, empty = null) {
  const { width: w, height: h, data } = frame;
  const drift = stability(before, frame);
  if (drift.moved)
    return {
      type: "blocked",
      message: "Image déplacée ou cible masquée. Vérifie les repères.",
    };
  const threshold = clip(32 + drift.noise * 2, 36, 72);
  const mask = new Uint8Array(w * h),
    source = before.data;
  const [left, top, right, bottom] = region(grid, w, h);
  let count = 0;
  for (let y = top; y <= bottom; y++)
    for (let x = left; x <= right; x++) {
      const k = y * w + x,
        i = k * 4;
      if (distance(data, source, i, drift.offset) < threshold) continue;
      // Broad soft shadows change intensity, without a new sharp edge or colour.
      const chroma =
        Math.abs(data[i] - data[i + 1] - (source[i] - source[i + 1])) +
        Math.abs(data[i + 2] - data[i + 1] - (source[i + 2] - source[i + 1]));
      if (
        chroma < 24 &&
        data[i + 1] < source[i + 1] &&
        data[i + 1] > source[i + 1] * 0.54
      )
        continue;
      mask[k] = 1;
      count++;
    }
  const size = Math.min(w, h);
  if (count < Math.max(13, size * 0.045)) return { type: "clear" };
  if (count > w * h * 0.036)
    return {
      type: "blocked",
      message: "Main, ombre ou mouvement devant la cible.",
    };
  const parts = components(mask, w, h, Math.max(12, size * 0.035));
  if (!parts.length) return { type: "clear" };
  const [part, ...rest] = parts;
  if (empty && empty !== before && removed(empty, before, frame, part))
    return { type: "gone", message: "Retrait ou rebond. Vérifie les scores." };
  const feature = profile(part, w);
  const extension = refineTip(feature, source, frame, drift);
  const { point, taper, aspect, length, tipWidth, tailWidth } = feature;
  if (
    length < size * 0.025 ||
    aspect < 1.6 ||
    length > size * 0.58 ||
    part.length < count * 0.32
  ) {
    return {
      type: "uncertain",
      message: "Changement ambigu. Touche la pointe ou indique un raté.",
    };
  }
  const board = grid.toBoard(point),
    zone = locate(board);
  if (Math.hypot(...board) > 200)
    return {
      type: "uncertain",
      message: "Impact hors zone. Vérifie le lancer.",
    };
  const reasons = [];
  if ((!extension && tipWidth > 1.45) || extension > length * 0.38)
    reasons.push("Extrémité incertaine");
  if (taper < 2.1 || tipWidth > size * 0.006 || tailWidth - tipWidth < 1.3)
    reasons.push("Pointe peu distincte");
  if (aspect < 2.8 || length < size * 0.075)
    reasons.push("Fléchette raccourcie");
  if (
    rest.some((s) => s.length > part.length * 0.1) ||
    count > part.length * 1.35
  )
    reasons.push("Plusieurs changements");
  if (zone.margin < 3.2) reasons.push("Près d’un fil");
  if (!zone.hit.n) reasons.push("Hors cible");
  if (drift.ratio > 0.018 || drift.noise > 8) reasons.push("Image instable");
  if (
    point[0] - left < 3 ||
    right - point[0] < 3 ||
    point[1] - top < 3 ||
    bottom - point[1] < 3
  )
    reasons.push("Vue tronquée");
  const confidence = clip(
    0.72 +
      0.07 * Math.min(2, aspect / 3) +
      0.12 * Math.min(1, taper / 4) -
      0.19 * reasons.length,
    0.15,
    0.98,
  );
  return {
    type: "dart",
    ...zone,
    point,
    confidence,
    reasons,
    feature,
    auto: !reasons.length && confidence >= 0.89,
  };
}
// All frames live only in this object. No video, photo or image data enters the match.
export class Observer {
  constructor(grid) {
    this.grid = grid;
    this.reset();
  }
  reset() {
    this.empty = this.reference = this.previous = this.proposal = null;
    this.stable = 0;
    this.clearing = false;
    this.movement = false;
    this.blocked = false;
    this.count = 0;
  }
  // The accepted image is already stable. Only a new movement or turn
  // should lock the controls for another three frames.
  accept(candidate = this.proposal) {
    if (!candidate) return;
    this.reference = candidate.frame;
    this.count++;
    this.proposal = null;
    this.movement = false;
    this.blocked = false;
  }
  ignore() {
    if (this.proposal) this.reference = this.proposal.frame;
    this.proposal = null;
    this.movement = false;
    this.blocked = false;
  }
  remove() {
    this.clearing = true;
    this.proposal = null;
    this.stable = 0;
  }
  push(frame) {
    const shift = this.previous && stability(this.previous, frame);
    this.previous = frame;
    if (!shift || shift.moved || shift.ratio > 0.00055 || shift.noise > 6) {
      if (this.reference && shift?.moved) this.blocked = true;
      if (this.reference && shift?.ratio > 0.0006) this.movement = true;
      this.stable = 0;
      return { type: "wait" };
    }
    if (++this.stable < 3) return { type: "wait" };
    if (!this.reference) {
      this.empty = this.reference = frame;
      return { type: "ready" };
    }
    const emptyChange =
      this.clearing || this.count > 0
        ? compare(this.empty, frame, this.grid)
        : null;
    if (this.clearing) {
      if (emptyChange.type === "clear") {
        this.reset();
        this.empty = this.reference = this.previous = frame;
        this.stable = 3;
        return { type: "ready" };
      }
      return { type: "remove" };
    }
    if (this.count && emptyChange.type === "clear") {
      this.proposal = null;
      return {
        type: "gone",
        message:
          "Une fléchette a disparu. Vérifie la volée avant de continuer.",
      };
    }
    const result = compare(this.reference, frame, this.grid, this.empty);
    if (result.type === "clear") {
      const possibleBounce = this.movement || this.proposal;
      this.movement = false;
      this.proposal = null;
      return { type: possibleBounce ? "bounce" : "ready" };
    }
    if (result.type === "gone") {
      this.proposal = null;
      return result;
    }
    if (result.type === "blocked") {
      this.proposal = null;
      this.blocked = true;
      return result;
    }
    if (this.blocked && result.type === "dart") {
      result.auto = false;
      result.reasons.push("Vue interrompue");
      result.confidence = Math.min(0.68, result.confidence);
    }
    this.proposal = { ...result, frame };
    return result;
  }
}
