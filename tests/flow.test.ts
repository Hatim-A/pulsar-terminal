import { it, expect } from "vitest";
import { byId, generate, depth, type Frame } from "../src/market";
import { flowWindow, profile } from "../src/flow";
import {
  explainFill,
  emptyAccount,
  place,
  match,
  protect,
  starter,
} from "../src/broker";
const tape = generate();
it("preserves every share while classifying flat observations by the last price change", () => {
  const b = byId.NVDA.base;
  const frames = [0, 1, 1, 1, -1, 0].map((change, t) => ({
    t,
    quotes: { NVDA: { p: b + change, v: (t + 1) * 100 } },
  }));
  const samples = flowWindow(frames, "NVDA", 2, 4);
  expect(samples.map((x) => x.direction)).toEqual([1, 1, -1]);
  const bins = profile(samples, 20);
  expect(bins.poc.low).toBe(b + 1);
  expect(bins.total).toBe(300);
  expect(bins.delta).toBe(100);
  expect(bins.rows.reduce((n, r) => n + r.total, 0)).toBe(300);
  const first = profile(flowWindow(frames, "NVDA", 0, 0), 20);
  expect(first.poc.neutral).toBe(100);
  expect(first.delta).toBe(0);
});
it("builds a replay-bounded, integer-cent volume profile", () => {
  const views = flowWindow(tape, "MSFT", 1800, 2345);
  expect(views).toEqual(flowWindow(tape.slice(0, 2346), "MSFT", 1800, 2345));
  const bins = profile(views, 28);
  expect(bins.total).toBe(tape[2345].quotes.MSFT.v - tape[1799].quotes.MSFT.v);
  expect(bins.rows.length).toBeLessThanOrEqual(28);
  expect(bins.poc.total).toBe(Math.max(...bins.rows.map((r) => r.total)));
  expect(bins.rows.reduce((sum, r) => sum + r.up + r.down + r.neutral, 0)).toBe(
    bins.total,
  );
  expect(
    bins.rows.every((r) => Number.isInteger(r.low) && r.high >= r.low),
  ).toBe(true);
});
it("explains each seeded buy at its own historical quote", () => {
  for (const o of starter(tape).history) {
    const r = explainFill(o, tape[o.tick]);
    expect(r.legs.reduce((n, l) => n + l.take, 0)).toBe(o.qty);
    expect(r.value).toBe(o.value);
    expect(r.best).toBe(tape[o.tick].quotes[o.symbol].p + 1);
    expect(() => explainFill(o, tape[o.tick + 1])).toThrow();
  }
});
it("reconciles a multi-level fill, price improvement and cost beyond the best ask", () => {
  const f = tape[2182],
    symbol = "T",
    limit = f.quotes[symbol].p + 15;
  const book = depth(symbol, f.t, f.quotes[symbol].p);
  const qty = book.asks[0].size + 1;
  const entry = place(emptyAccount(), { symbol, qty, side: "Buy", limit }, f)
    .history[0];
  const receipt = explainFill(entry, f);
  expect(receipt.legs.length).toBe(2);
  expect(receipt.legs[1].take).toBe(1);
  expect(receipt.slippage).toBe(book.asks[1].p - book.asks[0].p);
  expect(receipt.improvement).toBe(qty * limit - entry.value);
  expect(receipt.value).toBe(entry.value);
});
it("explains a triggered stop through the bids even though its target limit is higher", () => {
  const f = tape.at(-1)!,
    p = f.quotes.NVDA.p;
  const a = protect(starter(tape), "NVDA", 20, p - 100, p + 100, f);
  const gap: Frame = {
    t: f.t + 1,
    quotes: { ...f.quotes, NVDA: { p: p - 300, v: f.quotes.NVDA.v + 1000 } },
  };
  const sell = match(a, gap).history[0];
  const receipt = explainFill(sell, gap);
  expect(receipt.best).toBe(p - 301);
  expect(receipt.value).toBe(sell.value);
  expect(receipt.improvement).toBeUndefined();
});
import { mapData } from "../src/flowMap";
it("keeps the density map anchored to the displayed book with no future observations", () => {
  const a = mapData(tape, "NVDA", 431, 5);
  const b = mapData(tape.slice(0, 432), "NVDA", 431, 5);
  expect(a.heat).toEqual(b.heat);
  expect(a.points).toHaveLength(60);
  const last = a.points.at(-1)!;
  expect(last.tick).toBe(431);
  expect(a.heat.at(-1)!.get(last.book.bids[0].p)).toBeGreaterThanOrEqual(
    last.book.bids[0].size,
  );
  expect(a.distribution.total).toBe(
    tape[431].quotes.NVDA.v - tape[371].quotes.NVDA.v,
  );
});
