import { byId, stocks, type Frame, type Bar } from "./market";
import { sampleSeries } from "./analytics";

// Synthetic index levels in cents. Weights are fixed at the prior close.
export const benchmarks = [
  { id: "S&P 500", base: 646835, sectors: [0, 1, 2, 3, 4, 5] },
  { id: "NASDAQ", base: 2167530, sectors: [0, 2] },
  { id: "DOW", base: 4538571, sectors: [1, 3, 4, 5] },
  { id: "RUSSELL", base: 231742, sectors: [1, 5] },
].map((index) => {
  const basket = stocks.filter((s) => index.sectors.includes(s.sector));
  const cap = basket.reduce((sum, s) => sum + s.cap, 0);
  return {
    ...index,
    members: basket.map((s) => ({
      id: s.id,
      weight: (index.base * s.cap) / (s.base * cap),
    })),
    cache: new WeakMap<Frame, number>(),
  };
});
export const baskets = Object.fromEntries(benchmarks.map((b) => [b.id, b]));
export function quoteFor(frame: Frame, id: string) {
  const benchmark = baskets[id];
  if (!benchmark) return frame.quotes[id].p;
  let quote = benchmark.cache.get(frame);
  if (quote === undefined) {
    quote = benchmark.members.reduce(
      (v, s) => v + s.weight * frame.quotes[s.id].p,
      0,
    );
    benchmark.cache.set(frame, quote);
  }
  return quote;
}
export function performanceLine(
  tape: Frame[],
  id: string,
  tick: number,
  minutes: number,
  limit = 360,
) {
  const start = minutes ? Math.max(0, tick - minutes * 12) : 0;
  const base = minutes
    ? quoteFor(tape[start], id)
    : (baskets[id] ?? byId[id]).base;
  return sampleSeries(
    start,
    tick,
    (t) => 100 * (quoteFor(tape[t], id) / base - 1),
    limit,
  );
}
export function measure(data: Bar[], start: number, finish: number) {
  const left = data.findIndex((b) => b.time === start),
    right = data.findIndex((b) => b.time === finish);
  if (left < 0 || right < 0) return;
  const a = data[left],
    b = data[right];
  return {
    a,
    b,
    delta: b.close - a.close,
    returnPct: (b.close / a.close - 1) * 100,
    seconds: Math.abs(start - finish),
    volume: data
      .slice(Math.min(left, right), Math.max(left, right) + 1)
      .reduce((sum, b) => sum + b.volume, 0),
  };
}
