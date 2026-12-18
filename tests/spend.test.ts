import { it, expect } from "vitest";
import {
  toTicks,
  toLots,
  toMicros,
  generate,
  depth,
  assets,
  MAX_LOTS,
  quoteInput,
  amountInput,
  cashInput,
} from "../src/market";
import {
  emptyAccount,
  place,
  lotsForBudget,
  available,
  execution,
} from "../src/broker";
const tape = generate(60);
it("rejects lost decimal places even if the difference falls below float precision", () => {
  expect(toLots("BTC", "0.100000000000000001")).toBeNaN();
  expect(toTicks("PEPE", "0.0000123456000000000001")).toBeNaN();
  expect(toTicks("PEPE", "1e-10")).toBe(1);
  expect(toLots("PEPE", "5e7")).toBe(5000);
  expect(toLots("PEPE", "50000000.000")).toBe(5000);
  expect(toMicros("1.0000001")).toBeNaN();
  expect(toMicros("0.000001")).toBe(1);
  expect(toMicros("0x10")).toBeNaN();
  expect(toMicros("1e999")).toBeNaN();
  for (const { id, base } of assets) {
    expect(toTicks(id, quoteInput(id, base))).toBe(base);
    expect(toLots(id, amountInput(id, MAX_LOTS))).toBe(MAX_LOTS);
  }
});
it("maximizes the executable amount within a USDT budget on each new book", () => {
  for (const { id: symbol } of assets) {
    for (const f of [tape[4], tape[31], tape[60]]) {
      for (const budget of [1, 1_000_000, 65_000_012_345]) {
        const qty = lotsForBudget(symbol, budget, f);
        const draft = { symbol, side: "Buy" as const, qty };
        if (qty) {
          const order = place(emptyAccount(), draft, f).history[0];
          expect(order.value).toBeGreaterThan(0);
          expect(order.value).toBeLessThanOrEqual(budget);
        }
        const next = execution({ ...draft, qty: qty + 1 }, f);
        expect(!next || next > budget || qty === MAX_LOTS).toBe(true);
      }
    }
  }
});
it("uses the whole resting price for a limit and never rounds a fractional lot up", () => {
  const f = tape[60];
  const symbol = "PEPE";
  const limit = depth(symbol, f.t, f.quotes.PEPE.p).bids[0].p;
  const budget = toMicros("100.000054");
  const qty = lotsForBudget(symbol, budget, f, limit);
  const a = emptyAccount();
  const resting = place(a, { symbol, qty, side: "Buy", limit }, f);
  expect(resting.pending.length).toBe(1);
  expect(available(a) - available(resting)).toBe(qty * limit);
  expect(qty * limit).toBeLessThanOrEqual(budget);
  expect((qty + 1) * limit).toBeGreaterThan(budget);
  expect(lotsForBudget("DOGE", 1, f, 0)).toBe(0);
  expect(toMicros(cashInput(budget))).toBe(budget);
});
