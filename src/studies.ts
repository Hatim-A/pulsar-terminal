import {
  byId,
  assets,
  windowStart,
  dayStart,
  type Frame,
  type Bar,
} from "./market";
import { sampleSeries } from "./analytics";

// Synthetic index levels in micro-units. Weights are fixed at session start.
export const benchmarks = [
  { id: "TOTAL", base: 3231e6, sectors: [0, 1, 2, 3, 4, 5] },
  { id: "MEME", base: 1248e6, sectors: [0] },
  { id: "SOL ECO", base: 873e6, sectors: [2] },
  { id: "DEFI", base: 615e6, sectors: [4] },
].map((index) => {
  const basket = assets.filter((s) => index.sectors.includes(s.sector));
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
export const benchmarkFor = (symbol: string) => {
  const sector = byId[symbol].sector;
  return (
    benchmarks.find((b) => b.sectors.length === 1 && b.sectors[0] === sector)
      ?.id ?? "TOTAL"
  );
};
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
export function openingQuote(tape: Frame[], id: string, tick: number) {
  const previous = tape[dayStart(tick) - 1];
  return previous ? quoteFor(previous, id) : (baskets[id] ?? byId[id]).base;
}
export function performanceLine(
  tape: Frame[],
  id: string,
  tick: number,
  minutes: number,
  limit = 360,
) {
  const start = windowStart(tick, minutes);
  const base = minutes
    ? quoteFor(tape[start], id)
    : openingQuote(tape, id, tick);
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
