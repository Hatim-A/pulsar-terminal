import { depth, time, quote, byId, type Frame } from "./market";
import { flowWindow, profile } from "./flow";

export function mapData(
  tape: Frame[],
  symbol: string,
  end: number,
  minutes: number,
) {
  const from = Math.max(0, end - minutes * 12 + 1);
  const samples = flowWindow(tape, symbol, from, end);
  const points = samples.map((s) => ({
    ...s,
    book: depth(symbol, s.tick, s.p),
  }));
  const distribution = profile(samples, 52);
  const maxVolume = Math.max(...points.map((p) => p.volume));
  // Use the actual ladder spacing, even when a coin trades above $400.
  const step = Math.max(1, points[0].book.asks[1].p - points[0].book.asks[0].p);
  const low = Math.min(...points.map((p) => p.book.bids[15].p)) - step * 3;
  const high = Math.max(...points.map((p) => p.book.asks[15].p)) + step * 3;
  // Keep a short, fading history at each absolute price. A crash may leave
  // a wide empty region between books. Sparse maps avoid filling that gap.
  let last = new Map<number, number>();
  let peak = 0;
  const heat = points.map(({ book }) => {
    const levels = new Map<number, number>();
    for (const [p, size] of last)
      if (size > 0.075 * peak) levels.set(p, size * 0.77);
    for (const side of [book.bids, book.asks]) {
      for (const { p, size } of side) {
        const cell = Math.round(p / step) * step;
        const value = Math.max(size, levels.get(cell) ?? 0);
        levels.set(cell, value);
        peak = Math.max(peak, value);
      }
    }
    last = levels;
    return levels;
  });
  return {
    symbol,
    points,
    distribution,
    maxVolume,
    low,
    high,
    peak,
    step,
    heat,
  };
}
export type Model = ReturnType<typeof mapData>;
export type Modes = { depth: boolean; volume: boolean; trades: boolean };
// Custom properties and the heat ramp only change with the theme. Reading
// them forces a style recalculation, so keep one copy per theme.
const themes = new Map<
  string,
  { c: (key: string) => string; ramp: string[] }
>();
function themed(node: HTMLCanvasElement) {
  const key =
    document.documentElement.dataset.theme +
    (document.body.classList.contains("alarm") ? " alarm" : "");
  let entry = themes.get(key);
  if (!entry) {
    const css = getComputedStyle(node);
    const values = new Map(
      [
        "muted",
        "accent",
        "up",
        "down",
        "grid",
        "deep",
        "ink",
        "flow-night",
        "flow-sky",
        "flow-violet",
        "flow-deep",
        "flow-bright",
        "flow-ice",
        "flow-hot",
      ].map((name) => [name, css.getPropertyValue("--" + name).trim()]),
    );
    const c = (name: string) => values.get(name) ?? "";
    const palette = document.createElement("canvas");
    palette.width = 256;
    palette.height = 1;
    const pc = palette.getContext("2d")!,
      gradient = pc.createLinearGradient(0, 0, 256, 0);
    [
      "flow-night",
      "flow-violet",
      "flow-deep",
      "flow-bright",
      "flow-ice",
      "flow-hot",
    ].forEach((name, i) =>
      gradient.addColorStop([0, 0.24, 0.48, 0.68, 0.85, 1][i], c(name)),
    );
    pc.fillStyle = gradient;
    pc.fillRect(0, 0, 256, 1);
    const px = pc.getImageData(0, 0, 256, 1).data;
    const ramp = Array.from(
      { length: 256 },
      (_, i) =>
        "rgb(" + px[4 * i] + "," + px[4 * i + 1] + "," + px[4 * i + 2] + ")",
    );
    entry = { c, ramp };
    themes.set(key, entry);
  }
  return entry;
}
export function paint(node: HTMLCanvasElement, m: Model, mode: Modes) {
  const ctx = node.getContext("2d")!;
  const width = node.clientWidth,
    height = node.clientHeight;
  if (width < 1 || height < 1) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  // Resizing a canvas reallocates its bitmap. Every pixel is repainted below,
  // so keep the buffer when the size has not changed.
  const pixelWidth = Math.round(width * dpr),
    pixelHeight = Math.round(height * dpr);
  if (node.width !== pixelWidth) node.width = pixelWidth;
  if (node.height !== pixelHeight) node.height = pixelHeight;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  const { c, ramp } = themed(node);
  const axis = c("muted"),
    accent = c("accent"),
    up = c("up"),
    down = c("down"),
    grid = c("grid"),
    bg = c("deep"),
    ink = c("ink");
  const { points, distribution, low, high, step, heat, peak } = m;
  const slim = width < 520;
  const right =
      width -
      Math.max(
        slim ? 60 : 74,
        (byId[m.symbol].precision + 3) * (slim ? 6.7 : 7.4),
      ),
    bars = slim ? 53 : Math.min(105, height * 0.19);
  const bottom = height - 26,
    chartHeight = bottom - bars;
  const hist = mode.volume ? Math.min(124, right * (slim ? 0.145 : 0.14)) : 0;
  const field = right - hist;
  // Leave pre-open space blank until we have a minute of observations.
  const stride = field / Math.max(12, points.length);
  const offset = Math.max(0, field - points.length * stride);
  const x = (i: number) => offset + (i + 0.5) * stride,
    y = (p: number) => (chartHeight * (high - p)) / (high - low);
  const rect = (
    left: number,
    top: number,
    w: number,
    h: number,
    color: string,
    alpha = 1,
  ) => {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.fillRect(left, top, w, h);
  };
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  const shade = ctx.createLinearGradient(0, 0, 0, chartHeight);
  shade.addColorStop(0, c("flow-night"));
  shade.addColorStop(0.5, c("flow-sky"));
  shade.addColorStop(1, c("flow-night"));
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, right, chartHeight);
  const font = "500 " + (slim ? 10 : 11) + 'px "Geist Mono",monospace';
  ctx.font = font;
  const label = (
    text: string,
    x: number,
    y: number,
    color = axis,
    align: CanvasTextAlign = "center",
  ) => {
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
  };
  const ticks = Math.max(3, Math.floor(chartHeight / 48));
  const unit = Math.pow(10, Math.floor(Math.log10((high - low) / ticks)));
  const delta = Math.max(
    1,
    unit *
      ([1, 2, 2.5, 5, 10].find((v) => v * unit >= (high - low) / ticks) ?? 10),
  );
  const current = points.at(-1)!;
  rect(right, 0, 1, bottom, grid);
  for (let p = Math.ceil(low / delta) * delta; p <= high; p += delta) {
    const row = y(p);
    rect(0, Math.round(row), right, 1, axis, 0.1);
    if (row < 11 || row > chartHeight - 11 || Math.abs(row - y(current.p)) < 20)
      continue;
    label(quote(m.symbol, p), width - 8, row + 3, axis, "right");
  }
  const span = Math.max(
    1,
    Math.ceil(
      points.length / Math.max(2, Math.floor(field / (slim ? 82 : 105))),
    ),
  );
  for (let i = points.length - 1; i >= 0; i -= span) {
    const xx = Math.round(x(i));
    rect(xx, 0, 1, bottom, axis, 0.09);
    if (xx > 22 || points.length === 1)
      label(
        time(points[i].tick, true),
        Math.min(right - 30, Math.max(29, xx)),
        height - 7,
      );
  }
  if (mode.depth) {
    // Group cells by color, then fill each group as one path. Cells never
    // overlap, so this draws the same pixels with far fewer state changes.
    const h = (chartHeight * step) / (high - low);
    const groups: Path2D[] = [];
    heat.forEach((levels, i) => {
      const left = Math.round(offset + i * stride),
        w = Math.round(offset + (i + 1) * stride) - left;
      for (const [p, v] of levels) {
        const k = Math.round(Math.min(1, v / (peak * 0.9)) * 255);
        (groups[k] ??= new Path2D()).rect(
          left,
          y(p) - h / 2,
          w,
          Math.max(1, h - 0.45),
        );
      }
    });
    groups.forEach((path, k) => {
      ctx.fillStyle = ramp[k];
      ctx.globalAlpha = Math.min(0.94, 0.28 + (k / 255) * 1.22);
      ctx.fill(path);
    });
  }
  if (mode.volume) {
    rect(field, 0, hist, chartHeight, bg, 0.48);
    rect(field, 0, 1, chartHeight, axis, 0.27);
    for (const b of distribution.rows) {
      if (!b.total) continue;
      const w = ((hist - 4) * b.total) / distribution.poc.total;
      const top = y(b.high + 0.5),
        h = Math.max(1, y(b.low - 0.5) - top - 0.9);
      const a = ((b.up + 0.5 * b.neutral) / b.total) * w;
      rect(right - a, top, a, h, up, 0.69);
      rect(right - w, top, w - a, h, down, 0.66);
      if (b === distribution.poc) rect(field, top + h / 2, hist, 1, ink, 0.8);
    }
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x(points.length - 1), y(current.p));
  ctx.lineTo(right, y(current.p));
  ctx.stroke();
  ctx.setLineDash([]);
  const line = new Path2D();
  points.forEach(({ p }, i) =>
    i ? line.lineTo(x(i), y(p)) : line.moveTo(x(i), y(p)),
  );
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = bg + "af";
  ctx.stroke(line);
  ctx.strokeStyle = ink;
  ctx.lineWidth = slim ? 1.25 : 1.65;
  ctx.stroke(line);
  rect(0, chartHeight, right, 1, axis, 0.2);
  rect(0, bottom, right, 1, axis, 0.2);
  // At high density show the largest observation in each small group.
  // Keep the price line, bars, cursor and statistics at full resolution.
  const bucket = Math.max(1, Math.ceil((slim ? 6 : 9) / stride));
  const bubbles = new Set<number>([points.length - 1]);
  if (mode.trades) {
    for (let i = 0; i < points.length - 1; i += bucket) {
      let largest = i;
      for (let j = i + 1; j < Math.min(points.length, i + bucket); j++)
        if (points[j].volume > points[largest].volume) largest = j;
      if (points[largest].volume >= m.maxVolume * 0.12) bubbles.add(largest);
    }
  }
  points.forEach(({ p, direction, volume }, i) => {
    const shift = volume / m.maxVolume;
    const alpha = direction > 0 ? up : direction < 0 ? down : axis;
    const barHeight = shift * (bars - 12);
    rect(
      Math.floor(offset + stride * i) + 0.5,
      bottom - barHeight,
      Math.max(1, Math.floor(stride) - 0.75),
      barHeight,
      alpha,
      0.36 + 0.6 * shift,
    );
    if (!bubbles.has(i)) return;
    const r = Math.max(1.6, (slim ? 5.3 : 10.5) * Math.sqrt(shift));
    ctx.beginPath();
    ctx.arc(x(i), y(p), r, 0, 2 * Math.PI);
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = alpha;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = i === points.length - 1 ? ink : bg;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  });
  rect(right + 2, y(current.p) - 10, width - right - 3, 20, ink);
  label(quote(m.symbol, current.p), width - 7, y(current.p) + 3, bg, "right");
  label("VOL", width - 8, chartHeight + 18, accent, "right");
  return { field, chartHeight, stride, offset, width, height };
}
