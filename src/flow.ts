import { byId, type Frame } from "./market";

export type Print = {
  tick: number;
  p: number;
  volume: number;
  direction: -1 | 0 | 1;
};
export type Bin = {
  low: number;
  high: number;
  up: number;
  down: number;
  neutral: number;
  total: number;
};

// Each observation combines five seconds of trading. Carry the last nonzero
// tick direction across flat periods, including those straddling a window.
export function flowWindow(
  tape: Frame[],
  symbol: string,
  from: number,
  to: number,
): Print[] {
  const start = Math.max(0, Math.floor(from)),
    end = Math.min(tape.length - 1, Math.floor(to));
  const out: Print[] = [];
  const prior = (i: number) =>
    i ? tape[i - 1].quotes[symbol].p : byId[symbol].base;
  let direction: Print["direction"] = 0;
  for (let i = Math.min(start, end); i >= 0; i--) {
    const diff = tape[i].quotes[symbol].p - prior(i);
    if (diff) {
      direction = diff > 0 ? 1 : -1;
      break;
    }
  }
  for (let tick = start; tick <= end; tick++) {
    const { p, v } = tape[tick].quotes[symbol];
    const diff = p - prior(tick);
    if (diff) direction = diff > 0 ? 1 : -1;
    out.push({
      tick,
      p,
      volume: v - (tick ? tape[tick - 1].quotes[symbol].v : 0),
      direction,
    });
  }
  return out;
}
export function profile(points: Print[], maxRows: number) {
  if (!points.length || !(maxRows >= 1))
    throw Error("A profile needs observations and at least one row");
  let lo = Infinity,
    hi = -Infinity;
  for (const x of points) {
    lo = Math.min(lo, x.p);
    hi = Math.max(hi, x.p);
  }
  const step = Math.ceil((hi - lo + 1) / Math.floor(maxRows));
  const rows = Array.from(
    { length: Math.ceil((hi - lo + 1) / step) },
    (_, i): Bin => ({
      low: lo + i * step,
      high: lo + (i + 1) * step - 1,
      up: 0,
      down: 0,
      neutral: 0,
      total: 0,
    }),
  );
  let total = 0,
    delta = 0,
    up = 0,
    down = 0;
  for (const { p, volume, direction } of points) {
    const row = rows[Math.floor((p - lo) / step)];
    row.total += volume;
    if (direction > 0) {
      row.up += volume;
      up += volume;
    } else if (direction < 0) {
      row.down += volume;
      down += volume;
    } else row.neutral += volume;
    total += volume;
    delta += direction * volume;
  }
  const poc = rows.reduce((peak, row) =>
    peak.total >= row.total ? peak : row,
  );
  return { rows, step, poc, total, delta, up, down };
}
export function compact(n: number) {
  const a = Math.abs(n);
  return a >= 1e6
    ? (n / 1e6).toFixed(2) + "M"
    : a >= 1000
      ? (n / 1e3).toFixed(1) + "K"
      : String(n);
}
