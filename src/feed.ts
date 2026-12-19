import {
  MICRO,
  assets,
  before,
  byId,
  earlier,
  generate,
  setClock,
  toLots,
  type Asset,
  type Frame,
} from "./market";
import {
  FeedError,
  decimals,
  exchangeInfo,
  klines,
  listed,
  tradingDay,
  type Candle,
  type Day,
} from "./binance";
import { detector } from "./detect";

export type Mode = "live" | "sim";
export type Source = {
  mode: Mode;
  frames: Frame[];
  // Reports large moves. The stream keeps the one that scanned the history.
  detect?: ReturnType<typeof detector>;
  // Why a requested live session runs on the simulation instead.
  fallback?: string;
  // Pairs the exchange does not list. They leave a live session.
  missing: string[];
};

// Start the tape on a whole hour, four to five hours back, so candles of up to
// an hour line up with the clock and the first chart already has history.
const HISTORY_HOURS = 4;
const BOOT_TIMEOUT = 9000;
const KEY = "pulsarFeed";

export function preferredMode(): Mode {
  const asked = new URLSearchParams(location.search).get("feed");
  if (asked === "sim" || asked === "live") return asked;
  return localStorage.getItem(KEY) === "sim" ? "sim" : "live";
}
export function chooseMode(mode: Mode) {
  localStorage.setItem(KEY, mode);
  const url = new URL(location.href);
  url.searchParams.delete("feed");
  location.assign(url);
}

let resolved: Source | undefined;
let pending: Promise<Source> | undefined;
export function connect() {
  return (pending ??= open().then((source) => (resolved = source)));
}
// The app loads after connect() settles. Tests and tools that import the
// store directly get the simulation.
export const current = () =>
  (resolved ??= { mode: "sim", frames: generate(), missing: [] });

async function open(): Promise<Source> {
  if (preferredMode() === "sim")
    return { mode: "sim", frames: generate(), missing: [] };
  try {
    return await live();
  } catch (error) {
    const reason =
      error instanceof FeedError
        ? error.message
        : "The live feed failed to start (" + (error as Error).message + ")";
    return { mode: "sim", frames: generate(), missing: [], fallback: reason };
  }
}

async function live(): Promise<Source> {
  if (navigator.onLine === false)
    throw new FeedError("This device is offline", "network");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BOOT_TIMEOUT);
  const { signal } = controller;
  try {
    const now = Date.now();
    const epoch = Math.floor((now / 1000 - HISTORY_HOURS * 3600) / 3600) * 3600;
    const ids = assets.map((a) => a.id);
    // Check listings first: Binance's error replies carry no CORS header, so
    // a request for an unlisted pair would surface as a console error.
    const present = await listed(ids, signal);
    if (present.length < ids.length / 2)
      throw new FeedError("Binance lists too few of these pairs", "server");
    const [filters, days, history] = await Promise.all([
      exchangeInfo(present, signal),
      tradingDay(present, signal),
      Promise.all(present.map((id) => klines(id, "1m", epoch * 1000, signal))),
    ]);
    const candles: Record<string, Candle[]> = {};
    present.forEach((id, i) => {
      // A pair on break keeps its last price but has no recent candles.
      if (filters[id]?.status === "TRADING" && days[id] && history[i].length)
        candles[id] = history[i];
    });
    const missing = ids.filter((id) => !candles[id]);
    if (missing.length > ids.length / 2)
      throw new FeedError("Binance lists too few of these pairs", "server");
    for (const id of missing) {
      assets.splice(
        assets.findIndex((a) => a.id === id),
        1,
      );
      delete byId[id];
    }
    for (const a of assets)
      retune(a, decimals(filters[a.id].tickSize), days[a.id]);
    setClock(epoch);
    const detect = detector();
    const frames = build(candles, epoch, Date.now(), days, detect);
    return { mode: "live", frames, missing, detect };
  } finally {
    clearTimeout(timer);
  }
}

// Adopt the exchange's price increment and today's opening price. Lots stay
// one quantity step per price tick per micro-USDT, as in the simulation.
export function retune(a: Asset, precision: number, day: Day) {
  const simulated = a.base / a.scale;
  a.precision = Math.min(10, precision);
  a.scale = 10 ** a.precision;
  a.lot = a.scale / MICRO;
  a.base = Math.max(1, Math.round(day.open * a.scale));
  // Supply changes slowly, so scale the reference capitalization by price.
  a.cap = +((a.cap * day.open) / simulated).toPrecision(3);
  const lots = toLots(a.id, a.defaultQty);
  if (!Number.isSafeInteger(lots) || lots < 1)
    a.defaultQty = String(nice(1000 / day.open, a.lot));
}
// A round amount near the target that is a whole number of lots.
function nice(target: number, lot: number) {
  let magnitude = 10 ** Math.floor(Math.log10(target));
  // log10 rounds up just below a power of ten.
  if (magnitude > target) magnitude /= 10;
  const step = [5, 2, 1].map((m) => m * magnitude).find((v) => v <= target)!;
  const lots = Math.max(1, Math.round(step / lot));
  return Number((lots * lot).toPrecision(12));
}

// Rebuild five-second observations from one-minute candles. Each minute
// passes through its open, its extremes in a plausible order and its close,
// so one-minute bars drawn from the tape match the exchange's candles.
export function build(
  candles: Record<string, Candle[]>,
  epoch: number,
  now: number,
  days: Record<string, Day> = {},
  detect = detector(),
) {
  const last = Math.floor((now / 1000 - epoch) / 5);
  const ids = assets.map((a) => a.id).filter((id) => candles[id]);
  const prices: Record<string, Float64Array> = {};
  const volumes: Record<string, Float64Array> = {};
  for (const id of ids) {
    const { scale } = byId[id];
    const rows = new Map(candles[id].map((c) => [c.time, c]));
    const p = new Float64Array(last + 1),
      v = new Float64Array(last + 1);
    const first = candles[id][0];
    let close = Math.round(first.open * scale),
      total = 0;
    before[id] = { p: close, v: 0 };
    for (let minute = 0; minute * 12 <= last; minute++) {
      const c = rows.get((epoch + minute * 60) * 1000);
      const open = c ? Math.round(c.open * scale) : close;
      const high = c ? Math.round(c.high * scale) : close;
      const low = c ? Math.round(c.low * scale) : close;
      const end = c ? Math.round(c.close * scale) : close;
      const lots = c ? (c.volume * MICRO) / scale : 0;
      const ticks = Math.min(12, last - minute * 12 + 1);
      // Waypoints at the start, a third, two thirds and the end of the minute.
      const span = (ticks - 1) / 11;
      const points =
        end >= open ? [open, low, high, end] : [open, high, low, end];
      const at = [0, 4 * span, 8 * span, 11 * span];
      for (let i = 0; i < ticks; i++) {
        let k = 0;
        while (k < 2 && i > at[k + 1]) k++;
        const width = at[k + 1] - at[k];
        const f = width > 0 ? Math.min(1, (i - at[k]) / width) : 1;
        const tick = minute * 12 + i;
        p[tick] = Math.max(
          1,
          Math.round(points[k] + (points[k + 1] - points[k]) * f),
        );
        v[tick] = Math.round(total + (lots * (i + 1)) / ticks);
      }
      total += lots;
      close = end;
    }
    prices[id] = p;
    volumes[id] = v;
    const day = days[id];
    const midnight = Math.floor(now / 86400000) * 86400;
    if (day && epoch > midnight) {
      const { scale: s } = byId[id];
      earlier[id] = {
        high: Math.round(day.high * s),
        low: Math.round(day.low * s),
        volume: Math.max(0, Math.round((day.volume * MICRO) / s - total)),
      };
    }
  }
  const frames: Frame[] = [];
  for (let t = 0; t <= last; t++) {
    const quotes: Frame["quotes"] = {};
    for (const id of ids) quotes[id] = { p: prices[id][t], v: volumes[id][t] };
    frames.push({ t, quotes });
    // The forming tick reports when it closes.
    if (t < last) {
      const news = detect(frames, t);
      if (news) frames[t] = { ...frames[t], news };
    }
  }
  return frames;
}
