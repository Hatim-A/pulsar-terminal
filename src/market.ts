// Each price tick multiplied by one quantity step is one micro-USDT.
// The broker only multiplies integers. Human prices and units live at the UI boundary.
export const MICRO = 1_000_000;
export const MAX_LOTS = 20_000_000;
export const sectors = [
  "Memecoins",
  "Majors",
  "Solana",
  "Layer 1",
  "DeFi",
  "AI & infra",
];
export type Asset = {
  id: string;
  name: string;
  base: number;
  cap: number;
  sector: number;
  bias: number;
  beta: number;
  precision: number;
  scale: number;
  lot: number;
  defaultQty: string;
};
const coin = (
  id: string,
  name: string,
  open: number,
  precision: number,
  cap: number,
  sector: number,
  bias: number,
  beta: number,
  defaultQty: string,
): Asset => {
  const scale = 10 ** precision;
  return {
    id,
    name,
    base: Math.round(open * scale),
    precision,
    scale,
    lot: scale / MICRO,
    cap,
    sector,
    bias,
    beta,
    defaultQty,
  };
};
// Simulated capitalization in billions of USDT. Categories are exclusive for clustering.
export const assets = [
  coin("DOGE", "Dogecoin", 0.18234, 5, 27.4, 0, 5.7, 2.3, "1000"),
  coin("BTC", "Bitcoin", 96312.4, 1, 1915, 1, 1.15, 0.65, "0.01"),
  coin("ETH", "Ethereum", 3490.28, 2, 420, 1, -1.3, 0.82, "0.25"),
  coin("SOL", "Solana", 166.52, 3, 81, 2, 2.9, 1.4, "5"),
  coin("PEPE", "Pepe", 0.00001245, 10, 5.23, 0, 4, 2.8, "10000000"),
  coin("SHIB", "Shiba Inu", 0.00001803, 10, 10.6, 0, -3.4, 2.1, "10000000"),
  coin("WIF", "dogwifhat", 1.8321, 4, 1.83, 2, -4.3, 2.8, "100"),
  coin("BONK", "Bonk", 0.00002745, 10, 2.1, 2, 3.9, 2.7, "10000000"),
  coin("FLOKI", "Floki", 0.000194, 9, 1.9, 0, -3.8, 2.6, "1000000"),
  coin("BRETT", "Brett", 0.08567, 6, 0.85, 0, 6.5, 3.1, "2000"),
  coin("TURBO", "Turbo", 0.005812, 7, 0.4, 0, -4.2, 2.65, "25000"),
  coin("XRP", "XRP", 2.3674, 4, 135, 1, 2.3, 1.15, "100"),
  coin("BNB", "BNB", 641.25, 2, 92, 1, -1.1, 0.88, "1"),
  coin("LTC", "Litecoin", 107.08, 3, 8, 1, -0.96, 1.06, "5"),
  coin("BCH", "Bitcoin Cash", 469.98, 2, 9.32, 1, -0.6, 1.08, "1"),
  coin("PENGU", "Pudgy Penguins", 0.02318, 6, 1.46, 2, 5.4, 2.95, "10000"),
  coin("POPCAT", "Popcat", 0.6263, 5, 0.61, 2, -7.5, 2.95, "500"),
  coin("JUP", "Jupiter", 0.8845, 5, 2.4, 2, -2.6, 1.7, "500"),
  coin("RAY", "Raydium", 4.812, 4, 1.4, 2, 1.8, 1.72, "100"),
  coin("ADA", "Cardano", 0.8762, 5, 31, 3, 0.8, 1.32, "500"),
  coin("AVAX", "Avalanche", 36.17, 3, 15, 3, 1.3, 1.51, "10"),
  coin("SUI", "Sui", 3.823, 4, 11, 3, 3.5, 1.73, "100"),
  coin("TON", "Toncoin", 5.29, 4, 13, 3, -2.1, 1.28, "100"),
  coin("DOT", "Polkadot", 7.41, 4, 11, 3, -3.1, 1.4, "100"),
  coin("TRX", "TRON", 0.2453, 5, 21, 3, -1.3, 1.04, "1000"),
  coin("UNI", "Uniswap", 12.528, 4, 7.5, 4, -2.2, 1.66, "20"),
  coin("AAVE", "Aave", 304.16, 2, 4.6, 4, -1.27, 1.22, "2"),
  coin("CRV", "Curve DAO", 0.847, 5, 1.1, 4, -3.1, 1.77, "500"),
  coin("LDO", "Lido DAO", 1.886, 4, 1.7, 4, 0.6, 1.45, "200"),
  coin("ENA", "Ethena", 0.827, 5, 2.5, 4, -2.6, 1.95, "500"),
  coin("CAKE", "PancakeSwap", 2.622, 4, 0.76, 4, 2.9, 1.9, "100"),
  coin("LINK", "Chainlink", 23.85, 3, 15, 5, 2.1, 1.35, "20"),
  coin("TAO", "Bittensor", 483.91, 2, 3.8, 5, 3.7, 1.94, "1"),
  coin("RENDER", "Render", 7.93, 4, 4.1, 5, -2.3, 1.75, "50"),
  coin("FET", "Fetch.ai", 1.263, 4, 3.1, 5, 3.1, 1.82, "200"),
  coin("NEAR", "NEAR Protocol", 5.47, 4, 6.5, 5, -1.4, 1.53, "100"),
  coin("FIL", "Filecoin", 5.1, 4, 3.3, 5, -2.6, 1.78, "100"),
];
export const byId: Record<string, Asset> = Object.fromEntries(
  assets.map((s) => [s.id, s]),
);
const formats = new Map<string, Intl.NumberFormat>();
const format = (value: number, min: number, max = min) => {
  const key = min + "/" + max;
  if (!formats.has(key))
    formats.set(
      key,
      new Intl.NumberFormat("en-US", {
        minimumFractionDigits: min,
        maximumFractionDigits: max,
      }),
    );
  return formats.get(key)!.format(value);
};
export const price = (micros: number) =>
  format(micros / MICRO, 2, Math.abs(micros) < 10000 ? 6 : 2);
export const quote = (id: string, p: number, extra = 0) =>
  format(p / byId[id].scale, byId[id].precision, byId[id].precision + extra);
export const quoteInput = (id: string, p: number) =>
  (p / byId[id].scale).toFixed(byId[id].precision);
export const tickSize = (id: string) => quoteInput(id, 1);
export const units = (id: string, lots: number) =>
  (lots * byId[id].scale) / MICRO;
export const amountInput = (id: string, lots: number) =>
  String(units(id, lots));
export const amount = (id: string, lots: number) =>
  format(units(id, lots), 0, Math.max(0, 6 - byId[id].precision));
export const compactUnits = (id: string, lots: number): string => {
  if (lots < 0) return "-" + compactUnits(id, -lots);
  const v = units(id, lots);
  return v >= 1e12
    ? (v / 1e12).toFixed(2) + "T"
    : v >= 1e9
      ? (v / 1e9).toFixed(2) + "B"
      : v >= 1e6
        ? (v / 1e6).toFixed(2) + "M"
        : v >= 10000
          ? (v / 1000).toFixed(1) + "K"
          : amount(id, lots);
};
// Convert the decimal text directly. Parsing to a float first can erase
// off-step digits, especially after the tenth decimal of a meme pair.
function scaledInteger(text: string, decimals: number) {
  const raw = text.trim();
  if (raw.length > 80) return NaN;
  const parts = /^([+-]?)([0-9]*)(?:[.]([0-9]*))?(?:e([+-]?[0-9]+))?$/i.exec(
    raw,
  );
  if (!parts || !(parts[2] || parts[3])) return NaN;
  const fraction = parts[3] ?? "";
  const digits = (parts[2] + fraction).replace(/^0+/, "");
  if (!digits) return 0;
  const shift = decimals + Number(parts[4] ?? 0) - fraction.length;
  if (shift + digits.length < 1 || shift + digits.length > 16) return NaN;
  if (shift < 0 && /[^0]/.test(digits.slice(shift))) return NaN;
  const num = Number(
    parts[1] +
      (shift < 0 ? digits.slice(0, shift) : digits + "0".repeat(shift)),
  );
  return Number.isSafeInteger(num) ? num : NaN;
}
export const toTicks = (id: string, text: string) =>
  scaledInteger(text, byId[id].precision);
export const toLots = (id: string, text: string) =>
  scaledInteger(text, 6 - byId[id].precision);
export const toMicros = (text: string) => scaledInteger(text, 6);
export const cashInput = (micros: number) => String(micros / MICRO);
export const money = (c: number) =>
  (c < 0 ? "−" : c > 0 ? "+" : "") + "$" + price(Math.abs(c));
export const pct = (p: number) => (p > 0 ? "+" : "") + p.toFixed(2) + "%";
export const move = (s: Asset, p: number) => (p / s.base - 1) * 100;
export const dir = (v: number) => (v >= 0 ? "up" : "down");
export const time = (t: number, seconds = false) =>
  new Date((start + t * 5) * 1000).toISOString().slice(11, seconds ? 19 : 16);
// Tick zero in Unix seconds. The simulation opens at a UTC midnight. A live
// session starts its tape a few hours back, on a whole hour.
export let start = Date.UTC(2026, 10, 14, 0, 0) / 1000;
// Ticks between the previous UTC midnight and tick zero.
export let dayOffset = 0;
export function setClock(epoch: number) {
  start = epoch;
  dayOffset = Math.round((epoch % 86400) / 5);
}
export function rng(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export type News = {
  tick: number;
  headline: string;
  crash?: boolean;
  sector?: number;
  id?: string;
  shock: number;
  // Seen in live prices rather than written by the simulation.
  observed?: boolean;
};
const catalysts: News[] = [
  {
    tick: 182,
    sector: 2,
    headline: "Solana pools see a wave of liquidity withdrawals",
    shock: -0.004,
  },
  {
    tick: 472,
    sector: 3,
    headline: "Layer 1 fees fall after capacity upgrades",
    shock: 0.006,
  },
  {
    tick: 801,
    id: "WIF",
    headline: "Large WIF holder deposits tokens on an exchange",
    shock: -0.009,
  },
  {
    tick: 1204,
    sector: 4,
    headline: "DeFi lending pools tighten collateral rules",
    shock: -0.007,
  },
  {
    tick: 1560,
    id: "SOL",
    headline: "Solana validator client ships a latency fix",
    shock: 0.003,
  },
  {
    tick: 1814,
    sector: 5,
    headline: "New demand lifts decentralized compute markets",
    shock: 0.008,
  },
  {
    tick: 2172,
    id: "BTC",
    headline: "Bitcoin miners move reserves to exchanges",
    shock: -0.004,
  },
  {
    tick: 2395,
    id: "DOGE",
    headline: "DOGE payment pilot opens across 180 merchants",
    shock: 0.0072,
  },
  {
    tick: 2670,
    id: "PEPE",
    headline: "Pepe holders vote to retire treasury tokens",
    shock: 0.0035,
  },
  {
    tick: 2890,
    sector: 2,
    headline: "Solana DEX volume surges as BONK pools deepen",
    shock: 0.004,
  },
  {
    tick: 2960,
    sector: 3,
    headline: "Bridge congestion slows Layer 1 transfers",
    shock: -0.005,
  },
  {
    tick: 3087,
    id: "SHIB",
    headline: "SHIB burn rate jumps after a community vote",
    shock: 0.009,
  },
  {
    tick: 3257,
    sector: 0,
    headline: "Memecoin pools thin as large wallets rotate",
    shock: -0.006,
  },
  {
    tick: 3460,
    sector: 1,
    headline: "Spot crypto funds report net inflows",
    shock: 0.008,
  },
  {
    tick: 3650,
    sector: 5,
    headline: "Compute providers unlock staked tokens",
    shock: -0.005,
  },
  {
    tick: 3922,
    id: "ETH",
    headline: "Ethereum staking deposits rise after upgrade",
    shock: 0.008,
  },
  {
    tick: 4122,
    sector: 4,
    headline: "Lending protocol adds a second oracle",
    shock: 0.006,
  },
  {
    tick: 4424,
    headline: "Stablecoin supply expands across exchanges",
    shock: 0.003,
  },
];
export type Quote = { p: number; v: number };
// The last print before tick zero. The simulation starts from each base price.
export const before: Record<string, Quote> = {};
export const prior = (id: string): Quote =>
  before[id] ?? { p: byId[id].base, v: 0 };
// Trading between the UTC midnight and tick zero, when a live tape starts
// later in the day. Integer price ticks and lots.
export const earlier: Record<
  string,
  { high: number; low: number; volume: number }
> = {};
// A live frame may carry the exchange's order book for the selected pair.
export type Frame = {
  t: number;
  quotes: Record<string, Quote>;
  news?: News;
  book?: Book & { id: string };
};
export const seed = 152;
export function step(prev?: Frame, crash = false, shockAge = Infinity): Frame {
  const t = prev ? prev.t + 1 : 0,
    random = rng(seed * 10000 + t);
  const noise = () => (random() + random() + random() + random() - 2) * 1.732;
  const market = noise() * 0.000139,
    factors = sectors.map(() => noise() * 0.00019);
  const news: News | undefined = crash
    ? {
        tick: t,
        headline: "Liquidity shock triggers a market-wide selloff",
        shock: -0.064,
        crash: true,
      }
    : catalysts.find((n) => n.tick === t % 4560);
  const event = news && { ...news, tick: t };
  const quotes: Frame["quotes"] = {};
  for (const s of assets) {
    const last = prev?.quotes[s.id] ?? { p: s.base, v: 0 };
    const catalyst =
      news &&
      (!news.id || news.id === s.id) &&
      (news.sector === undefined || news.sector === s.sector)
        ? news.shock
        : 0;
    const shock = shockAge < 30 ? -0.001 + noise() * 0.0016 : 0;
    const change =
      s.bias / 295000 / (1 + t / 9000) +
      (market + factors[s.sector] + noise() * 0.00028 + shock) * s.beta +
      catalyst * (crash ? 0.7 + 0.3 * s.beta : 1);
    const exact = last.p * (1 + change);
    const p = Math.max(100, Math.floor(exact + random()));
    const vol = Math.round(
      (((800 + Math.sqrt(s.cap) * 740) * MICRO) / p) *
        (random() + 0.4) *
        (1 +
          0.38 * Math.sin(Math.floor(t / 12) * 7.3) +
          0.25 * Math.cos(t / 41)) *
        (1 + Math.abs(change) * 510) *
        (1 + 0.55 * Math.cos((t / 17280) * 2 * Math.PI)),
    );
    quotes[s.id] = { p, v: last.v + vol };
  }
  return { t, quotes, news: event };
}
export const initialTick = 2928;
export function generate(t = initialTick) {
  const frames: Frame[] = [];
  for (let i = 0; i <= t; i++) frames.push(step(frames[i - 1]));
  return frames;
}
export type Bar = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};
// A UTC day opens at the previous day's final mark. Windowed studies
// instead compare with the first available print inside the requested span.
export const DAY_TICKS = 24 * 60 * 12;
// A day that opened before tick zero starts at zero, and its opening price is
// the asset's base.
export const dayStart = (tick: number) =>
  Math.max(0, tick - ((tick + dayOffset) % DAY_TICKS));
export const windowStart = (tick: number, minutes: number) =>
  minutes ? Math.max(0, tick - minutes * 12) : dayStart(tick);
export const dayOpen = (frames: Frame[], id: string, tick: number) =>
  frames[dayStart(tick) - 1]?.quotes[id].p ?? byId[id].base;
export const dayMove = (frames: Frame[], id: string, tick: number) =>
  (frames[tick].quotes[id].p / dayOpen(frames, id, tick) - 1) * 100;
export const utcDate = (t: number) =>
  new Date((start + t * 5) * 1000).toISOString().slice(0, 10);

function rangeBar(
  frames: Frame[],
  id: string,
  first: number,
  last: number,
): Bar {
  const scale = byId[id].scale;
  const previous = frames[first - 1]?.quotes[id] ?? prior(id);
  const open = previous.p;
  let high = open,
    low = open;
  for (let i = first; i <= last; i++) {
    const p = frames[i].quotes[id].p;
    high = Math.max(high, p);
    low = Math.min(low, p);
  }
  return {
    time: start + first * 5,
    open: open / scale,
    high: high / scale,
    low: low / scale,
    close: frames[last].quotes[id].p / scale,
    volume: frames[last].quotes[id].v - previous.v,
  };
}
export function dayBar(frames: Frame[], id: string, tick: number): Bar {
  const first = dayStart(tick);
  const bar = rangeBar(frames, id, first, tick);
  const head = first === 0 && dayOffset ? earlier[id] : undefined;
  if (!head) return bar;
  // Include the part of the UTC day that precedes the tape.
  const { scale, base } = byId[id];
  return {
    ...bar,
    time: bar.time - dayOffset * 5,
    open: base / scale,
    high: Math.max(bar.high, head.high / scale, base / scale),
    low: Math.min(bar.low, head.low / scale, base / scale),
    volume: bar.volume + head.volume,
  };
}
export function bars(frames: Frame[], id: string, end: number, interval = 1) {
  const result: Bar[] = [];
  const n = 12 * interval;
  for (let i = 0; i <= end; i += n)
    result.push(rangeBar(frames, id, i, Math.min(end, i + n - 1)));
  return result;
}
export type Level = { p: number; size: number; total: number };
export type Book = { bids: Level[]; asks: Level[] };
// The book a frame trades against: the exchange's when the frame carries it,
// otherwise the deterministic model around the frame's price.
export const bookAt = (id: string, f: Frame): Book =>
  f.book?.id === id ? f.book : depth(id, f.t, f.quotes[id].p);
export function depth(id: string, t: number, p: number) {
  const width = Math.max(1, Math.round(p * 0.000065));
  const levels = (side: number) => {
    let total = 0;
    const random = rng(
      [...id].reduce((v, c) => v * 31 + c.charCodeAt(0), 0) * 100 + side,
    );
    return Array.from({ length: 16 }, (_, i) => {
      const wave =
        0.85 +
        0.24 * Math.sin(t * 0.32 + i * 5 + side) +
        rng(t * 300 + i + side * 40)() * 0.26;
      const size = Math.max(
        1,
        Math.floor(
          ((2600 + random() * 11400 + i * 220) * wave * MICRO) /
            Math.max(1000, p),
        ),
      );
      return { p: p + side * (1 + i * width), size, total: (total += size) };
    });
  };
  return { bids: levels(-1), asks: levels(1) };
}
