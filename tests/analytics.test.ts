import { it, expect } from "vitest";
import {
  perfSeries,
  momentum,
  radarData,
  sampleSeries,
} from "../src/analytics";
import { generate, assets } from "../src/market";
import { emptyAccount, place, summary } from "../src/broker";

const tape = generate(620);
it("tracks intraday equity before, at and after buys and sells without looking ahead", () => {
  const cash = emptyAccount();
  const buy = place(cash, { symbol: "DOGE", side: "Buy", qty: 9 }, tape[72]);
  const sell = place(buy, { symbol: "DOGE", side: "Sell", qty: 9 }, tape[81]);
  const events = new Map([
    [0, cash],
    [81, sell],
    [72, buy],
  ]);
  expect(
    perfSeries(tape, events, 71, 0).every((p) => p.value === cash.cash),
  ).toBe(true);
  const curve = perfSeries(tape, events, 90, 71);
  for (const { tick, value } of curve) {
    const account = tick < 72 ? cash : tick < 81 ? buy : sell;
    expect(value).toBe(cash.cash + summary(account, tape[tick]).pnl);
  }
  expect(curve.at(-1)?.value).toBe(sell.cash);
});
it("keeps the current mark and handles the opening print on its own", () => {
  expect(sampleSeries(0, 0, (x) => x)).toEqual([{ tick: 0, value: 0 }]);
  const sample = sampleSeries(34, 611, (x) => x, 80);
  expect(sample).toHaveLength(81);
  expect([sample[0].value, sample.at(-1)?.value]).toEqual([34, 611]);
});
it("uses 12 five-second ticks per minute and a consistent daily reference", () => {
  const s = assets[0],
    price = (tick: number) => tape[tick].quotes[s.id].p;
  expect(momentum(tape, s, 620, 5)).toBeCloseTo(
    100 * (price(620) / price(560) - 1),
  );
  expect(momentum(tape, s, 620, 30)).toBeCloseTo(
    100 * (price(620) / price(260) - 1),
  );
  expect(momentum(tape, s, 620, 0)).toBeCloseTo(
    100 * (price(620) / s.base - 1),
  );
  const { rows, ceiling } = radarData(tape, 620, 5);
  expect(new Set(rows.map((r) => r.angle)).size).toBe(assets.length);
  expect(rows.every((r) => Math.abs(r.value) <= ceiling)).toBe(true);
});
