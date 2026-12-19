import { expect, it } from "vitest";
import {
  MICRO,
  assets,
  before,
  byId,
  earlier,
  setClock,
  type Frame,
} from "../src/market";
import { build, retune } from "../src/feed";
import { detector, threshold } from "../src/detect";
import { report } from "../src/events";
import type { Candle } from "../src/binance";

const epoch = Date.UTC(2026, 11, 19, 12) / 1000;
const minute = (
  m: number,
  open: number,
  high: number,
  low: number,
  close: number,
): Candle => ({
  time: (epoch + m * 60) * 1000,
  open,
  high,
  low,
  close,
  volume: 1000 + m,
});

it("rebuilds five-second ticks that redraw each one-minute candle", () => {
  setClock(epoch);
  const candles = Array.from({ length: 31 }, (_, m) =>
    m % 2
      ? minute(
          m,
          0.2 + m / 1e4,
          0.2011 + m / 1e4,
          0.1985 + m / 1e4,
          0.1992 + m / 1e4,
        )
      : minute(
          m,
          0.2 + m / 1e4,
          0.2013 + m / 1e4,
          0.1989 + m / 1e4,
          0.2008 + m / 1e4,
        ),
  );
  const now = (epoch + 30 * 60 + 17) * 1000;
  const day = { open: 0.19, high: 0.25, low: 0.18, last: 0.2, volume: 90000 };
  const frames = build(
    { DOGE: candles },
    epoch,
    now,
    { DOGE: day },
    () => undefined,
  );
  const { scale } = byId.DOGE;
  const at = (v: number) => Math.round(v * scale);
  // Thirty closed minutes and four ticks of the forming one.
  expect(frames).toHaveLength(30 * 12 + 4);
  expect(frames.every((f, t) => f.t === t)).toBe(true);
  let lots = 0;
  for (let m = 0; m < 30; m++) {
    const ticks = frames.slice(m * 12, m * 12 + 12).map((f) => f.quotes.DOGE);
    const prices = ticks.map((q) => q.p);
    expect(prices[0]).toBe(at(candles[m].open));
    expect(prices[11]).toBe(at(candles[m].close));
    expect(Math.max(...prices)).toBe(at(candles[m].high));
    expect(Math.min(...prices)).toBe(at(candles[m].low));
    lots += (candles[m].volume * MICRO) / scale;
    expect(ticks[11].v).toBe(Math.round(lots));
  }
  // The forming minute ends on the latest price.
  expect(frames.at(-1)!.quotes.DOGE.p).toBe(at(candles[30].close));
  expect(before.DOGE).toEqual({ p: at(candles[0].open), v: 0 });
  // The day began before the tape. Its earlier trading is kept for day bars.
  const total = candles.reduce((v, c) => v + (c.volume * MICRO) / scale, 0);
  expect(earlier.DOGE).toEqual({
    high: at(0.25),
    low: at(0.18),
    volume: Math.round((day.volume * MICRO) / scale - total),
  });
});

it("repeats the last close over minutes without trades", () => {
  setClock(epoch);
  const candles = [minute(0, 1, 1.2, 0.9, 1.1), minute(3, 1.1, 1.3, 1, 1.2)];
  const frames = build(
    { SOL: candles },
    epoch,
    (epoch + 4 * 60) * 1000,
    {},
    () => undefined,
  );
  const p = (t: number) => frames[t].quotes.SOL.p;
  const close = Math.round(1.1 * byId.SOL.scale);
  for (let t = 12; t < 36; t++) expect(p(t)).toBe(close);
  expect(frames[35].quotes.SOL.v).toBe(frames[12].quotes.SOL.v);
});

it("adopts the exchange's price increment and opening price", () => {
  const btc = byId.BTC;
  const simulated = btc.base / btc.scale;
  const cap = btc.cap;
  retune(btc, 2, {
    open: 100000,
    high: 101000,
    low: 99000,
    last: 100500,
    volume: 1,
  });
  expect(btc.precision).toBe(2);
  expect(btc.scale).toBe(100);
  expect(btc.lot).toBe(100 / MICRO);
  expect(btc.base).toBe(10_000_000);
  expect(btc.cap).toBe(+((cap * 100000) / simulated).toPrecision(3));
  expect(btc.defaultQty).toBe("0.01");
  // A default amount finer than the new lot size becomes a round amount.
  const pepe = byId.PEPE;
  pepe.defaultQty = "1000";
  retune(pepe, 10, {
    open: 0.00001,
    high: 0.00001,
    low: 0.00001,
    last: 0.00001,
    volume: 1,
  });
  expect(pepe.defaultQty).toBe("50000000");
});

it("reports a coin's five-minute move once, then waits", () => {
  const flat = (t: number): Frame => ({
    t,
    quotes: Object.fromEntries(assets.map((s) => [s.id, { p: s.base, v: 0 }])),
  });
  const frames = Array.from({ length: 400 }, (_, t) => flat(t));
  const rise = (id: string, from: number, size: number) => {
    for (let t = from; t < 400; t++)
      frames[t].quotes[id].p = Math.round(
        byId[id].base * (1 + (size * Math.min(60, t - from)) / 60),
      );
  };
  rise("DOGE", 200, 0.03);
  rise("XRP", 240, -0.05);
  const detect = detector();
  const news = frames.flatMap((_, t) => detect(frames, t) ?? []);
  expect(threshold(byId.DOGE.beta)).toBeCloseTo(1.84);
  // DOGE crosses its threshold 37 ticks in. XRP waits out the spacing.
  expect(news.map((n) => [n.tick, n.id])).toEqual([
    [237, "DOGE"],
    [297, "XRP"],
  ]);
  expect(news[0].headline).toBe("DOGE rises 1.8% in five minutes");
  expect(news[0].shock).toBeCloseTo(0.0185, 3);
  expect(news[1].headline).toBe("XRP slides 4.8% in five minutes");
  expect(news.every((n) => n.observed)).toBe(true);
});

it("pins live reports to the trading session under way", () => {
  setClock(epoch);
  const at = (hour: number) =>
    report({
      tick: ((hour - 12 + 24) % 24) * 720,
      headline: "",
      shock: 0.01,
      id: "BTC",
      observed: true,
    }).city;
  expect(at(12)).toBe("London session");
  expect(at(13)).toBe("New York session");
  expect(at(21)).toBe("San Francisco session");
  expect(at(23)).toBe("Sydney session");
  expect(at(1)).toBe("Tokyo session");
  expect(at(4)).toBe("Hong Kong session");
});
