import { expect, it } from "vitest";
import {
  DAY_TICKS,
  byId,
  dayBar,
  dayMove,
  dayStart,
  generate,
  step,
  utcDate,
  type Frame,
} from "../src/market";
import { momentum } from "../src/analytics";
import { performanceLine, quoteFor, openingQuote } from "../src/studies";
import { emptyAccount, place } from "../src/broker";
import { journal } from "../src/journal";

it("keeps a short time window anchored to the first print in early replay", () => {
  const tape = generate(70);
  for (const end of [0, 1, 22, 59, 60, 61, 70]) {
    for (const m of [5, 30]) {
      const point = performanceLine(tape, "DOGE", end, m).at(-1)!;
      expect(momentum(tape, byId.DOGE, end, m)).toBeCloseTo(point.value, 11);
    }
  }
});

it("resets UTC day prices, basket bases and volume while retaining the paper wallet", () => {
  // Supply only the observations a midnight boundary is allowed to read.
  const tape: Frame[] = [];
  const start = DAY_TICKS;
  tape[start - 1] = { ...generate(2)[2], t: start - 1 };
  for (let t = start; t <= start + 10; t++) tape[t] = step(tape[t - 1]);
  const before = tape[start - 1].quotes.DOGE;
  const latest = tape[start + 10].quotes.DOGE;
  const bar = dayBar(tape, "DOGE", start + 10);
  expect(dayStart(start + 10)).toBe(start);
  expect(bar.open).toBe(before.p / byId.DOGE.scale);
  expect(bar.volume).toBe(latest.v - before.v);
  expect(dayMove(tape, "DOGE", start + 10)).toBeCloseTo(
    100 * (latest.p / before.p - 1),
    10,
  );
  expect(bar.high).toBe(
    Math.max(...tape.slice(start - 1).map((f) => f.quotes.DOGE.p)) /
      byId.DOGE.scale,
  );
  expect(openingQuote(tape, "TOTAL", start + 10)).toBe(
    quoteFor(tape[start - 1], "TOTAL"),
  );
  expect(performanceLine(tape, "TOTAL", start + 10, 0)[0].tick).toBe(start);
  const prior = place(
    emptyAccount(),
    { symbol: "DOGE", qty: 100, side: "Buy" },
    tape[start - 1],
  );
  const sold = place(
    prior,
    { symbol: "DOGE", qty: 10, side: "Sell" },
    tape[start],
  );
  expect(sold.positions.DOGE.qty).toBe(90);
  expect(journal(sold)).toContain(utcDate(start - 1) + " 23:59:55");
  expect(journal(sold)).toContain(utcDate(start) + " 00:00:00");
});
