// All exchange prices, balances and cost bases are integer cents.
export const sectors = [
  "Technology",
  "Consumer",
  "Communications",
  "Financials",
  "Healthcare",
  "Energy",
];
export type Stock = {
  id: string;
  name: string;
  base: number;
  cap: number;
  sector: number;
  bias: number;
  beta: number;
};
const stock = (
  id: string,
  name: string,
  base: number,
  cap: number,
  sector: number,
  bias = 0,
  beta = 1,
): Stock => ({ id, name, base, cap, sector, bias, beta });
export const stocks = [
  stock("NVDA", "NVIDIA Corporation", 17832, 4320, 0, 2.1, 1.42),
  stock("AAPL", "Apple Inc.", 22945, 3520, 0, -0.4, 0.82),
  stock("MSFT", "Microsoft Corporation", 50261, 3730, 0, 1.13, 0.86),
  stock("TSLA", "Tesla, Inc.", 34123, 1090, 1, -0.1, 1.36),
  stock("AMZN", "Amazon.com, Inc.", 22242, 2340, 1, 1.1),
  stock("GOOGL", "Alphabet Inc.", 20438, 2470, 2, 0.6),
  stock("META", "Meta Platforms", 71429, 1800, 2, -0.9),
  stock("AMD", "Advanced Micro Devices", 16540, 272, 0, 1.2, 1.5),
  stock("NFLX", "Netflix, Inc.", 117638, 502, 2, 0.3),
  stock("AVGO", "Broadcom Inc.", 33215, 1540, 0, -0.4, 1.1),
  stock("PLTR", "Palantir Technologies", 16120, 370, 0, 0.15, 1.65),
  stock("ORCL", "Oracle Corporation", 22301, 620, 0, -1.1),
  stock("WMT", "Walmart Inc.", 10201, 818, 1, -0.24, 0.7),
  stock("COST", "Costco Wholesale", 98240, 437, 1, 0.1, 0.72),
  stock("HD", "Home Depot", 38510, 385, 1, -0.52, 0.7),
  stock("NKE", "Nike, Inc.", 7129, 103, 1, 0.28),
  stock("DIS", "Walt Disney Co.", 11425, 206, 2, 1.2),
  stock("T", "AT&T Inc.", 2807, 200, 2, -1.1, 0.7),
  stock("VZ", "Verizon Communications", 4211, 177, 2, -0.85, 0.6),
  stock("JPM", "JPMorgan Chase", 29812, 813, 3, 0.5, 0.74),
  stock("V", "Visa Inc.", 34201, 667, 3, 0.4, 0.72),
  stock("MA", "Mastercard", 57250, 515, 3, 0.6, 0.72),
  stock("BAC", "Bank of America", 4708, 351, 3, 0.32, 0.8),
  stock("GS", "Goldman Sachs", 73271, 229, 3, -1, 0.9),
  stock("AXP", "American Express", 31925, 216, 3, -0.4, 0.8),
  stock("LLY", "Eli Lilly & Co.", 74304, 711, 4, -1.1),
  stock("JNJ", "Johnson & Johnson", 17434, 421, 4, -0.6, 0.7),
  stock("UNH", "UnitedHealth Group", 31755, 289, 4, -0.8),
  stock("ABBV", "AbbVie Inc.", 20133, 355, 4, 0.2, 0.7),
  stock("MRK", "Merck & Co.", 8190, 204, 4, -0.25, 0.8),
  stock("PFE", "Pfizer Inc.", 2480, 140, 4, -1, 0.9),
  stock("XOM", "Exxon Mobil", 11016, 473, 5, 0.37, 0.72),
  stock("CVX", "Chevron Corporation", 15544, 309, 5, 0.21, 0.86),
  stock("COP", "ConocoPhillips", 9603, 120, 5, -0.62, 0.9),
  stock("SLB", "SLB Limited", 3456, 48, 5, 0.4),
  stock("EOG", "EOG Resources", 12020, 67, 5, -0.27),
  stock("PSX", "Phillips 66", 12782, 52, 5, -0.72),
];
export const byId = Object.fromEntries(stocks.map((s) => [s.id, s]));
export const price = (c: number) =>
  (c / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const money = (c: number) =>
  (c < 0 ? "−" : c > 0 ? "+" : "") + "$" + price(Math.abs(c));
export const pct = (p: number) => (p > 0 ? "+" : "") + p.toFixed(2) + "%";
export const move = (s: Stock, p: number) => (p / s.base - 1) * 100;
export const dir = (v: number) => (v >= 0 ? "up" : "down");
export const time = (t: number, seconds = false) =>
  new Date((34200 + t * 5) * 1000).toISOString().slice(11, seconds ? 19 : 16);
export const start = Date.UTC(2025, 8, 16, 9, 30) / 1000;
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
};
const catalysts: News[] = [
  {
    tick: 182,
    sector: 1,
    headline: "Retail demand softens as store traffic slips",
    shock: -0.004,
  },
  {
    tick: 472,
    sector: 3,
    headline: "Lenders report higher net interest margins",
    shock: 0.006,
  },
  {
    tick: 801,
    id: "TSLA",
    headline: "Tesla cuts delivery outlook for the quarter",
    shock: -0.009,
  },
  {
    tick: 1204,
    sector: 4,
    headline: "New pricing rules weigh on drugmakers",
    shock: -0.007,
  },
  {
    tick: 1560,
    id: "MSFT",
    headline: "Azure adds capacity in three regions",
    shock: 0.003,
  },
  {
    tick: 1814,
    sector: 5,
    headline: "Crude moves higher after inventory draw",
    shock: 0.008,
  },
  {
    tick: 2172,
    id: "AAPL",
    headline: "Apple suppliers flag slower device orders",
    shock: -0.004,
  },
  {
    tick: 2395,
    id: "NVDA",
    headline: "NVIDIA wins major AI infrastructure contract",
    shock: 0.0022,
  },
  {
    tick: 2670,
    id: "AMZN",
    headline: "Amazon expands same-day fulfillment",
    shock: 0.0035,
  },
  {
    tick: 2890,
    sector: 2,
    headline: "Streaming subscriptions beat estimates",
    shock: 0.004,
  },
  {
    tick: 2960,
    sector: 3,
    headline: "Bank shares slide on rising credit losses",
    shock: -0.005,
  },
  {
    tick: 3087,
    id: "AMD",
    headline: "AMD lifts data center revenue forecast",
    shock: 0.009,
  },
  {
    tick: 3257,
    sector: 0,
    headline: "Chip supply tightens after export review",
    shock: -0.006,
  },
  {
    tick: 3460,
    sector: 1,
    headline: "Consumer confidence rises above forecast",
    shock: 0.008,
  },
  {
    tick: 3650,
    sector: 5,
    headline: "Higher refinery output pushes oil lower",
    shock: -0.005,
  },
  {
    tick: 3922,
    id: "META",
    headline: "Meta raises guidance on ad growth",
    shock: 0.008,
  },
  {
    tick: 4122,
    sector: 4,
    headline: "New insurance deal supports healthcare",
    shock: 0.006,
  },
  { tick: 4424, headline: "Funds add equities into the close", shock: 0.003 },
];
export type Quote = { p: number; v: number };
export type Frame = { t: number; quotes: Record<string, Quote>; news?: News };
export const seed = 152;
export function step(prev?: Frame, crash = false, shockAge = Infinity): Frame {
  const t = prev ? prev.t + 1 : 0,
    random = rng(seed * 10000 + t);
  const noise = () => (random() + random() + random() + random() - 2) * 1.732;
  const market = noise() * 0.000094,
    factors = sectors.map(() => noise() * 0.00013);
  const news: News | undefined = crash
    ? {
        tick: t,
        headline: "Liquidity shock triggers a market-wide selloff",
        shock: -0.064,
        crash: true,
      }
    : catalysts.find((n) => n.tick === t);
  const quotes: Frame["quotes"] = {};
  for (const s of stocks) {
    const last = prev?.quotes[s.id] ?? { p: s.base, v: 0 };
    const catalyst =
      news &&
      (!news.id || news.id === s.id) &&
      (news.sector === undefined || news.sector === s.sector)
        ? news.shock
        : 0;
    const shock = shockAge < 30 ? -0.001 + noise() * 0.0016 : 0;
    const change =
      s.bias / 295000 +
      (market + factors[s.sector] + noise() * 0.00021 + shock) * s.beta +
      catalyst * (crash ? 0.7 + 0.3 * s.beta : 1);
    const exact = last.p * (1 + change);
    const p = Math.max(100, Math.floor(exact + random()));
    const vol = Math.round(
      (500 + s.cap * 8) *
        (random() + 0.4) *
        (1 +
          0.38 * Math.sin(Math.floor(t / 12) * 7.3) +
          0.25 * Math.cos(t / 41)) *
        (1 + Math.abs(change) * 1350) *
        (1 + 0.55 * Math.cos((t / 4680) * 2 * Math.PI)),
    );
    quotes[s.id] = { p, v: last.v + vol };
  }
  return { t, quotes, news };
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
export function bars(frames: Frame[], id: string, end: number, interval = 1) {
  const result: Bar[] = [];
  const n = 12 * interval;
  for (let i = 0; i <= end; i += n) {
    const open = (frames[i - 1]?.quotes[id].p ?? byId[id].base) / 100;
    const last = Math.min(end, i + n - 1);
    let high = open,
      low = open;
    for (let j = i; j <= last; j++) {
      const p = frames[j].quotes[id].p / 100;
      high = Math.max(high, p);
      low = Math.min(low, p);
    }
    result.push({
      time: start + i * 5,
      open,
      high,
      low,
      close: frames[last].quotes[id].p / 100,
      volume: frames[last].quotes[id].v - (frames[i - 1]?.quotes[id].v ?? 0),
    });
  }
  return result;
}
export type Level = { p: number; size: number; total: number };
export function depth(id: string, t: number, p: number) {
  const width = Math.max(1, Math.round(p * 0.000045));
  const levels = (side: number) => {
    let total = 0;
    const random = rng(id.charCodeAt(0) * 100 + side);
    return Array.from({ length: 16 }, (_, i) => {
      const wave =
        0.85 +
        0.24 * Math.sin(t * 0.32 + i * 5 + side) +
        rng(t * 300 + i + side * 40)() * 0.26;
      const size = Math.floor((200 + random() * 2250 + i * 43) * wave);
      return { p: p + side * (1 + i * width), size, total: (total += size) };
    });
  };
  return { bids: levels(-1), asks: levels(1) };
}
