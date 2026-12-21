// Deterministic camera artefacts. This fixture is not a real phone recording.
export function phoneFrame(
  frame,
  seed,
  { grain = 10, dx = 0, dy = 0, exposure = 0, stripe = 0 } = {},
) {
  const { width: w, height: h, data: source } = frame;
  const data = new Uint8ClampedArray(source.length);
  let state = seed;
  function sample() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state / 2147483648 - 1) * grain;
  }
  const ox = Math.floor(dx),
    oy = Math.floor(dy),
    a = dx - ox,
    b = dy - oy;
  for (let y = 0; y < h; y++) {
    const sy = Math.min(h - 2, Math.max(0, y + oy)),
      light = exposure + stripe * Math.sin(y * 0.08 + seed);
    for (let x = 0; x < w; x++) {
      const sx = Math.min(w - 2, Math.max(0, x + ox));
      const i = 4 * (y * w + x),
        j = 4 * (sy * w + sx);
      for (let c = 0; c < 3; c++) {
        const k = j + c;
        data[i + c] =
          light +
          sample() +
          (1 - b) * ((1 - a) * source[k] + a * source[k + 4]) +
          b * ((1 - a) * source[k + 4 * w] + a * source[k + 4 * w + 4]);
      }
      data[i + 3] = 255;
    }
  }
  return { data, width: w, height: h };
}
