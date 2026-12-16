import { expect, it } from "vitest";
import { bars, generate, step } from "../src/market";
it("reproduces the tape and aggregates volume without lookahead", () => {
  const f = generate(182);
  expect(f).toEqual(generate(182));
  expect(f[182].news?.shock).toBeLessThan(0);
  const data = bars(f, "NVDA", 181, 3);
  expect(data).toHaveLength(6);
  expect(data.reduce((v, b) => v + b.volume, 0)).toBe(f[181].quotes.NVDA.v);
  expect(data.at(-1)?.close).toBe(f[181].quotes.NVDA.p / 100);
  const crashed = step(f[180], true);
  expect(crashed.quotes.NVDA.p).toBeLessThan(f[181].quotes.NVDA.p * 0.94);
});
