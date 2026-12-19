import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MICRO, byId, setClock, type Book, type Quote } from "../src/market";
import { LiveFeed, type Status } from "../src/live";
import {
  FeedError,
  call,
  decimals,
  exchangeInfo,
  listed,
} from "../src/binance";

class FakeSocket {
  static OPEN = 1;
  static all: FakeSocket[] = [];
  readyState = 0;
  sent: { method: string; params: string[] }[] = [];
  closed = false;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly url: string) {
    FakeSocket.all.push(this);
  }
  send(text: string) {
    this.sent.push(JSON.parse(text));
  }
  close() {
    this.closed = true;
  }
  open() {
    this.readyState = 1;
  }
  emit(stream: string, data: unknown) {
    this.onmessage?.({ data: JSON.stringify({ stream, data }) });
  }
}

const epoch = Date.UTC(2026, 11, 19, 12) / 1000;
const second = (tick: number, offset = 0) => (epoch + tick * 5 + offset) * 1000;
const kline = (symbol: string, t: number, close: string, volume: string) => ({
  e: "kline",
  s: symbol,
  k: { t, c: close, h: close, l: close, v: volume, x: true },
});

let ticks: [number, Record<string, Quote>, [string, Book] | undefined][];
let statuses: Status[];
let feed: LiveFeed;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(second(100, 0.2));
  vi.stubGlobal("WebSocket", FakeSocket);
  vi.stubGlobal("window", {
    setInterval: (f: () => void, ms: number) => setInterval(f, ms),
    setTimeout: (f: () => void, ms: number) => setTimeout(f, ms),
    addEventListener() {},
    removeEventListener() {},
  });
  FakeSocket.all = [];
  setClock(epoch);
  ticks = [];
  statuses = [];
  const initial = {
    DOGE: { p: 20000, v: 500 },
    BTC: { p: 963124, v: 9000 },
  };
  feed = new LiveFeed(
    initial,
    {
      tick: (t, quotes, book) => ticks.push([t, quotes, book]),
      status: (s) => statuses.push(s),
    },
    99,
  );
});
afterEach(() => {
  feed.stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("turns one-second candles into the app's quotes, once a second", () => {
  feed.watch("DOGE");
  feed.start();
  const socket = FakeSocket.all[0];
  expect(socket.url).toBe(
    "wss://data-stream.binance.vision/stream?streams=" +
      "dogeusdt@kline_1s/btcusdt@kline_1s/dogeusdt@depth20@100ms",
  );
  socket.open();
  socket.emit(
    "dogeusdt@kline_1s",
    kline("DOGEUSDT", second(100), "0.21003", "1000"),
  );
  // The same second again: only the growth in volume counts.
  socket.emit(
    "dogeusdt@kline_1s",
    kline("DOGEUSDT", second(100), "0.21004", "1500"),
  );
  expect(statuses).toEqual(["live"]);
  vi.advanceTimersByTime(1000);
  const [tick, quotes, book] = ticks.at(-1)!;
  const lots = (n: number) => (n * MICRO) / byId.DOGE.scale;
  expect(tick).toBe(100);
  expect(quotes.DOGE).toEqual({ p: 21004, v: Math.round(500 + lots(1500)) });
  expect(quotes.BTC).toEqual({ p: 963124, v: 9000 });
  expect(book).toBeUndefined();
});

it("passes the watched book on at once and follows a new pair", () => {
  feed.watch("DOGE");
  feed.start();
  const socket = FakeSocket.all[0];
  socket.open();
  socket.emit("dogeusdt@depth20@100ms", {
    lastUpdateId: 1,
    bids: [
      ["0.20999", "100"],
      ["0.209991", "50"],
      ["0.20998", "300"],
    ],
    asks: [
      ["0.21001", "200"],
      ["0.21002", "0"],
      ["0.21003", "400"],
    ],
  });
  // Levels that round to one app price merge. Empty levels drop out.
  const [, , book] = ticks.at(-1)!;
  const size = (n: number) => Math.floor((n * MICRO) / byId.DOGE.scale);
  expect(book?.[0]).toBe("DOGE");
  expect(book?.[1].bids.map((l) => [l.p, l.size])).toEqual([
    [20999, size(150)],
    [20998, size(300)],
  ]);
  expect(book?.[1].asks.map((l) => l.total)).toEqual([
    size(200),
    size(200) + size(400),
  ]);
  feed.watch("BTC");
  expect(socket.sent.map((m) => m.method + " " + m.params)).toEqual([
    "UNSUBSCRIBE dogeusdt@depth20@100ms",
    "SUBSCRIBE btcusdt@depth20@100ms",
  ]);
  // A book for the old pair arriving late is ignored.
  socket.emit("dogeusdt@depth20@100ms", {
    lastUpdateId: 2,
    bids: [["0.2", "1"]],
    asks: [["0.3", "1"]],
  });
  vi.advanceTimersByTime(1000);
  expect(ticks.at(-1)![2]).toBeUndefined();
});

it("rebuilds the ticks a sleeping tab missed from the prices it received", () => {
  feed.start();
  const socket = FakeSocket.all[0];
  socket.open();
  vi.advanceTimersByTime(1000);
  // Timers stop while messages keep arriving, one price per tick.
  ["0.201", "0.202", "0.203", "0.204"].forEach((close, i) =>
    socket.emit(
      "dogeusdt@kline_1s",
      kline("DOGEUSDT", second(101 + i, 2), close, "10"),
    ),
  );
  ticks = [];
  vi.setSystemTime(second(105, 0.5));
  vi.advanceTimersByTime(1000);
  expect(ticks.map(([t, q, b]) => [t, q.DOGE.p, b])).toEqual([
    [101, 20100, undefined],
    [102, 20200, undefined],
    [103, 20300, undefined],
    [104, 20400, undefined],
    [105, 20400, undefined],
  ]);
});

it("marks a quiet stream delayed, then reconnects with backoff", () => {
  feed.start();
  const socket = FakeSocket.all[0];
  socket.open();
  socket.emit(
    "btcusdt@kline_1s",
    kline("BTCUSDT", second(100), "96312.5", "1"),
  );
  vi.advanceTimersByTime(11000);
  expect(statuses).toEqual(["live", "stale"]);
  vi.advanceTimersByTime(20000);
  // Silent for thirty seconds: drop the socket without waiting on it.
  expect(socket.closed).toBe(true);
  expect(statuses.at(-1)).toBe("offline");
  vi.advanceTimersByTime(1000);
  expect(FakeSocket.all).toHaveLength(2);
  // A refused connection backs off further each time.
  FakeSocket.all[1].onclose?.();
  vi.advanceTimersByTime(1000);
  expect(FakeSocket.all).toHaveLength(2);
  vi.advanceTimersByTime(1000);
  expect(FakeSocket.all).toHaveLength(3);
  feed.stop();
  vi.advanceTimersByTime(60000);
  expect(FakeSocket.all).toHaveLength(3);
  expect(FakeSocket.all[2].closed).toBe(true);
});

it("explains why the exchange refused", async () => {
  const answer = (status: number, body: unknown = {}) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", answer(451));
  await expect(call("ping")).rejects.toMatchObject({ reason: "region" });
  vi.stubGlobal("fetch", answer(429));
  await expect(call("ping")).rejects.toMatchObject({ reason: "rate" });
  vi.stubGlobal("fetch", answer(400, { code: -1121, msg: "Invalid symbol." }));
  await expect(call("ping")).rejects.toThrow(
    "Binance answered 400: Invalid symbol.",
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))),
  );
  const error = (await call("ping").catch((e) => e)) as FeedError;
  expect(error).toBeInstanceOf(FeedError);
  expect(error.reason).toBe("network");
});

it("reads listings and price increments", async () => {
  const fetch = vi.fn(async (url: string) => {
    const path = new URL(url).pathname;
    const body = path.endsWith("ticker/price")
      ? [{ symbol: "BTCUSDT" }, { symbol: "ETHBTC" }, { symbol: "DOGEUSDT" }]
      : {
          symbols: [
            {
              symbol: "BTCUSDT",
              status: "TRADING",
              filters: [
                { filterType: "PRICE_FILTER", tickSize: "0.01000000" },
                { filterType: "LOT_SIZE", stepSize: "0.00001000" },
              ],
            },
          ],
        };
    return new Response(JSON.stringify(body));
  });
  vi.stubGlobal("fetch", fetch);
  expect(await listed(["BTC", "DOGE", "BRETT"])).toEqual(["BTC", "DOGE"]);
  expect(await exchangeInfo(["BTC"])).toEqual({
    BTC: { status: "TRADING", tickSize: "0.01000000", stepSize: "0.00001000" },
  });
  expect(new URL(fetch.mock.calls[1][0]).searchParams.get("symbols")).toBe(
    '["BTCUSDT"]',
  );
  expect(decimals("0.01000000")).toBe(2);
  expect(decimals("1.00000000")).toBe(0);
  expect(decimals("0.00000001")).toBe(8);
});
