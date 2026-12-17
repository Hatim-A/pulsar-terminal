import { expect, it } from "vitest";
import {
  assets,
  amountInput,
  compactUnits,
  price,
  quoteInput,
  toLots,
  toTicks,
  generate,
  depth,
  step,
  units,
  time,
  MICRO,
  MAX_LOTS,
} from "../src/market";
import {
  emptyAccount,
  place,
  summary,
  explainFill,
  STARTING_CASH,
  sizeFor,
} from "../src/broker";
import { journal } from "../src/journal";
import { benchmarkFor } from "../src/studies";
const f = generate(200)[200];
it("round-trips price and quantity increments across every USDT pair", () => {
  for (const s of assets) {
    expect(toTicks(s.id, quoteInput(s.id, s.base))).toBe(s.base);
    for (const n of [1, 7, 3443, MAX_LOTS])
      expect(toLots(s.id, amountInput(s.id, n))).toBe(n);
    expect(units(s.id, 1) / s.scale).toBeCloseTo(1 / MICRO, 14);
    expect(toLots(s.id, s.defaultQty)).toBeGreaterThan(0);
  }
  expect(toTicks("DOGE", "0.010005")).toBeNaN();
  expect(toTicks("PEPE", "0.0000123456")).toBe(123456);
  expect(compactUnits("PEPE", -2_345_000)).toBe("-23.45B");
  expect(price(321)).toBe("0.000321");
  expect(toLots("BTC", "0.000015")).toBeNaN();
  expect(toLots("PEPE", "1")).toBeNaN();
});
it("reconciles partial exits, journal units and reservations on fractional BTC and millions of PEPE", () => {
  for (const [id, input] of [
    ["BTC", "0.12345"],
    ["PEPE", "50000000"],
    ["DOGE", "18234.7"],
  ]) {
    const qty = toLots(id, input);
    const a = place(emptyAccount(), { symbol: id, side: "Buy", qty }, f);
    const fill = explainFill(a.history[0], f);
    expect(fill.legs.reduce((n, l) => n + l.take * l.p, 0)).toBe(
      STARTING_CASH - a.cash,
    );
    expect(journal(a)).toContain("Filled," + input + ",");
    const sold = place(
      a,
      { symbol: id, qty: Math.floor(qty / 3), side: "Sell" },
      f,
    );
    const out = place(
      sold,
      { symbol: id, qty: sold.positions[id].qty, side: "Sell" },
      f,
    );
    expect(out.cash - STARTING_CASH).toBe(out.realized);
    expect(summary(out, f).pnl).toBe(out.realized);
  }
});
it("keeps every Max draft within the available quote balance and book", () => {
  for (const { id } of assets) {
    const order = { side: "Buy" as const, symbol: id, qty: 1 };
    const a = emptyAccount();
    const qty = sizeFor(a, order, f, 100);
    expect(place(a, { ...order, qty }, f).cash).toBeGreaterThanOrEqual(0);
    expect(depth(id, 200, f.quotes[id].p).bids[15].p).toBeGreaterThan(0);
  }
});
it("continues the same UTC tape through midnight", () => {
  const after = step({ ...f, t: 17279 });
  expect(time(after.t, true)).toBe("00:00:00");
  expect(after.quotes.BTC.v).toBeGreaterThan(f.quotes.BTC.v);
});

it("picks the sector basket when available and otherwise the full market", () => {
  expect(benchmarkFor("PEPE")).toBe("MEME");
  expect(benchmarkFor("SOL")).toBe("SOL ECO");
  expect(benchmarkFor("AAVE")).toBe("DEFI");
  expect(benchmarkFor("BTC")).toBe("TOTAL");
});
