import { expect, it } from "vitest";
import { bars, generate, step } from "../src/market";
it("reproduces the tape and aggregates volume without lookahead", () => {
  const f = generate(182);
  expect(f).toEqual(generate(182));
  expect(f[182].news?.shock).toBeLessThan(0);
  const data = bars(f, "DOGE", 181, 3);
  expect(data).toHaveLength(6);
  expect(data.reduce((v, b) => v + b.volume, 0)).toBe(f[181].quotes.DOGE.v);
  expect(data.at(-1)?.close).toBe(f[181].quotes.DOGE.p / 100000);
  const crashed = step(f[180], true);
  expect(crashed.quotes.DOGE.p).toBeLessThan(f[181].quotes.DOGE.p * 0.94);
});
it("combines a sector factor with a weaker market factor", () => {
  const frames = generate(700);
  const returns = (id: string) =>
    frames.slice(1).map((f, i) => f.quotes[id].p / frames[i].quotes[id].p - 1);
  const correlation = (x: number[], y: number[]) => {
    const centered = (a: number[]) => {
      const m = a.reduce((s, v) => s + v, 0) / a.length;
      return a.map((v) => v - m);
    };
    const a = centered(x),
      b = centered(y);
    const dot = (p: number[], q: number[]) =>
      p.reduce((s, v, i) => s + v * q[i], 0);
    return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
  };
  const tech = returns("DOGE");
  expect(correlation(tech, returns("PEPE"))).toBeGreaterThan(
    correlation(tech, returns("LINK")),
  );
});
