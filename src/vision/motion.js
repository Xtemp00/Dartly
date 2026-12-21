// Align the stable features of the original board, not the most recent dart.
// A sparse set of gradients keeps this independent of exposure and limits phone CPU cost.
function gradients(data, i, stride) {
  return [
    data[i + 8] - data[i - 8],
    data[i + 2 * stride] - data[i - 2 * stride],
  ];
}
export function landmarks(frame, grid) {
  const { width: w, height: h, data } = frame;
  const stride = w * 4;
  const step = Math.max(2, Math.floor(Math.min(w, h) / 96));
  const points = [];
  for (let y = 8; y < h - 8; y += step)
    for (let x = 8; x < w - 8; x += step) {
      const i = (x + y * w) * 4 + 1;
      const [gx, gy] = gradients(data, i, stride);
      if (Math.max(Math.abs(gx), Math.abs(gy)) < 54) continue;
      if (Math.hypot(...grid.toBoard([x, y])) < 176) points.push([i, gx, gy]);
    }
  return points;
}
export function align(frame, points) {
  const { width: w, height: h, data } = frame;
  if (points.length < 35) return frame;
  const stride = 4 * w;
  // Limit correction to four pixels. Larger movements require realignment.
  let best = Infinity,
    zero = Infinity,
    sx = 0,
    sy = 0;
  for (let dy = -4; dy <= 4; dy++)
    for (let dx = -4; dx <= 4; dx++) {
      const off = dy * stride + dx * 4;
      let cost = 0;
      for (let p = 0; p < points.length; p++) {
        const target = points[p],
          i = target[0] + off;
        cost += Math.min(
          96,
          Math.abs(data[i + 8] - data[i - 8] - target[1]) +
            Math.abs(data[i + 2 * stride] - data[i - 2 * stride] - target[2]),
        );
      }
      if (!off) zero = cost;
      if (cost < best) {
        best = cost;
        sx = dx;
        sy = dy;
      }
    }
  if ((!sx && !sy) || zero - best < points.length * 2) return frame;
  const output = new Uint8ClampedArray(data.length);
  for (let y = 0; y < h; y++) {
    const source =
      Math.max(0, Math.min(h - 1, y + sy)) * stride + 4 * Math.max(0, sx);
    const dest = y * stride + 4 * Math.max(0, -sx);
    output.set(data.subarray(source, source + stride - Math.abs(sx) * 4), dest);
    if (sx) {
      const edge = sx < 0 ? dest : dest + stride - (sx + 1) * 4;
      const start = sx < 0 ? y * stride : edge + 4;
      for (let j = 0; j < Math.abs(sx); j++)
        output.copyWithin(start + j * 4, edge, edge + 4);
    }
  }
  return { width: w, height: h, data: output, shift: [sx, sy] };
}
function patch(src, i, s) {
  return (
    (src[i - s - 4] +
      src[i - s] +
      src[i - s + 4] +
      src[i - 4] +
      src[i] +
      src[i + 4] +
      src[i + s - 4] +
      src[i + s] +
      src[i + s + 4]) /
    9
  );
}
// Compare neighbourhood luminance, not the noisiest RGB channel of single pixels.
// A small change at a high-contrast wire can come from focus or a subpixel shake.
export function stability(before, frame) {
  const { width: w, height: h, data: a } = before,
    b = frame.data;
  if (w !== frame.width || h !== frame.height) return { moved: true };
  const step = Math.max(2, Math.floor(Math.min(w, h) / 100)),
    stride = w * 4;
  let sum = 0,
    n = 0;
  for (let y = 2; y < h - 2; y += step)
    for (let x = 2; x < w - 2; x += step) {
      const i = (y * w + x) * 4 + 1;
      sum += b[i] - a[i];
      n++;
    }
  const offset = Math.round(sum / n);
  let scatter = 0,
    changed = 0,
    edges = 0;
  for (let y = 2; y < h - 2; y += step)
    for (let x = 2; x < w - 2; x += step) {
      const i = (y * w + x) * 4 + 1;
      const d = Math.abs(patch(b, i, stride) - patch(a, i, stride) - offset);
      scatter += Math.min(d, 50);
      const delta = Math.abs(b[i] - a[i] - offset);
      if (
        delta > 42 ||
        (delta > 28 &&
          Math.abs(a[i - 4] - a[i + 4]) +
            Math.abs(a[i - stride] - a[i + stride]) >
            57)
      )
        edges++;
      if (d > 33 && (d > 59 || !edgeChange(a, b, i - 1, stride, offset)))
        changed++;
    }
  return {
    offset,
    shake: edges / n > 0.005,
    noise: scatter / n,
    ratio: changed / n,
    moved: Math.abs(offset) > 38 || changed / n > 0.05 || scatter / n > 17,
  };
}
// Exclude pixels explained by a slight blur at an existing edge in either image.
export function edgeChange(a, b, i, stride, offset) {
  const delta = b[i + 1] - a[i + 1] - offset;
  if (Math.abs(delta) > 153 || Math.abs(delta) < 16) return false;
  const j = i + 1;
  let edge = false;
  for (const d of [-4, 4, -stride, stride])
    if (Math.abs(a[j + d] - a[j]) > 34) {
      edge = true;
      break;
    }
  if (!edge) return false;
  for (const d of [-4, 4, -stride, stride]) {
    const source = a[j + d] - a[j],
      target = b[j] - b[j + d];
    if (
      !(delta > 0
        ? Math.max(source, target) >= delta - 8
        : Math.min(source, target) <= delta + 8)
    )
      continue;
    const diff1 = b[i] - a[i] - (b[i + 1] - a[i + 1]);
    const diff2 = b[i + 2] - a[i + 2] - (b[i + 1] - a[i + 1]);
    if (Math.abs(diff1) + Math.abs(diff2) < 46) return true;
    // An edge between two coloured sectors should move along the same RGB gradient.
    for (const [src, change] of [
      [a, source],
      [b, -target],
    ]) {
      if (Math.abs(change) < 20) continue;
      const factor = delta / change;
      if (
        Math.abs(diff1 - factor * (src[i + d] - src[i] - change)) < 27 &&
        Math.abs(diff2 - factor * (src[i + d + 2] - src[i + 2] - change)) < 27
      )
        return true;
    }
  }
  return false;
}

// Average two consecutive, aligned exposures only after stabilisation. Keep the
// raw noise warning so smoothing can never promote a doubtful throw to auto.
export function denoise(previous, frame, shift) {
  if (shift.noise < 2.8 || shift.shake) return frame;
  const data = new Uint8ClampedArray(frame.data.length),
    a = previous.data,
    b = frame.data;
  for (let i = 0; i < data.length; i++) data[i] = (a[i] + b[i] + 1) >> 1;
  return {
    width: frame.width,
    height: frame.height,
    data,
    shift: frame.shift || previous.shift,
    noisy: true,
  };
}
