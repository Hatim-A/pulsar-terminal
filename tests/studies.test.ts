import { expect, it } from "vitest";
import { generate, byId, stocks, move, bars } from "../src/market";
import { benchmarks, quoteFor, performanceLine, measure } from "../src/studies";
const tape = generate(769);
it("reproduces four cap-weighted baskets with only eligible sectors", () => {
  for (const b of benchmarks) {
    const universe = stocks.filter((s) => b.sectors.includes(s.sector));
    const frame = tape[350];
    const expected =
      universe.reduce((v, s) => v + s.cap * move(s, frame.quotes[s.id].p), 0) /
      universe.reduce((v, s) => v + s.cap, 0);
    expect(quoteFor(frame, b.id)).toBeCloseTo(b.base * (1 + expected / 100), 5);
  }
  expect(quoteFor(tape[27], "AAPL")).toBe(tape[27].quotes.AAPL.p);
});
it("normalizes daily comparisons to the previous close, shorter windows to their first tick", () => {
  const day = performanceLine(tape, "NVDA", 581, 0);
  expect(day.at(-1)?.value).toBeCloseTo(
    move(byId.NVDA, tape[581].quotes.NVDA.p),
  );
  for (const id of ["NASDAQ", "NVDA"]) {
    const short = performanceLine(tape, id, 581, 15);
    expect(short[0]).toEqual({ tick: 401, value: 0 });
    expect(short.at(-1)?.tick).toBe(581);
    expect(short.at(-1)?.value).toBeCloseTo(
      (quoteFor(tape[581], id) / quoteFor(tape[401], id) - 1) * 100,
    );
    expect(performanceLine(tape.slice(0, 582), id, 581, 15)).toEqual(short);
    expect(performanceLine(tape, id, 0, 60)).toEqual([{ tick: 0, value: 0 }]);
  }
});
it("measures a candle range in either direction including each bar's volume", () => {
  const data = bars(tape, "NVDA", 719, 1);
  const first = data[8],
    last = data[25];
  const metrics = measure(data, first.time, last.time)!;
  expect(metrics.volume).toBe(tape[311].quotes.NVDA.v - tape[95].quotes.NVDA.v);
  expect(metrics.seconds).toBe(17 * 60);
  expect(metrics.delta).toBeCloseTo(last.close - first.close);
  expect(metrics.returnPct).toBeCloseTo((last.close / first.close - 1) * 100);
  expect(measure(data, last.time, first.time)?.delta).toBeCloseTo(
    -metrics.delta,
  );
  expect(measure(data, last.time, first.time)?.volume).toBe(metrics.volume);
  expect(measure(data.slice(0, 10), first.time, last.time)).toBeUndefined();
});
