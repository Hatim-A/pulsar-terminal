// Binance public market data. These endpoints need no account or API key and
// serve market data only. Browsers may call them directly: REST answers with
// permissive CORS headers and WebSockets are not subject to CORS.
export const REST = "https://data-api.binance.vision/api/v3/";
export const STREAM = "wss://data-stream.binance.vision/stream";
export const pair = (id: string) => id + "USDT";
export const coinOf = (symbol: string) => symbol.replace(/USDT$/, "");

export class FeedError extends Error {
  constructor(
    message: string,
    readonly reason: "region" | "network" | "timeout" | "rate" | "server",
  ) {
    super(message);
  }
}

export async function call<T>(
  path: string,
  params: Record<string, string | number> = {},
  signal?: AbortSignal,
): Promise<T> {
  const query = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  ).toString();
  let response: Response;
  try {
    response = await fetch(REST + path + (query ? "?" + query : ""), {
      signal,
    });
  } catch (error) {
    if (signal?.aborted)
      throw new FeedError("Binance did not answer in time", "timeout");
    throw new FeedError(
      "Binance is unreachable from this network (" +
        (error as Error).message +
        ")",
      "network",
    );
  }
  if (response.status === 451 || response.status === 403)
    throw new FeedError("Binance does not serve this region", "region");
  if (response.status === 429 || response.status === 418)
    throw new FeedError("Binance rate limit reached", "rate");
  if (!response.ok) {
    let detail = "";
    try {
      detail = ((await response.json()) as { msg?: string }).msg ?? "";
    } catch {
      // Keep the status alone.
    }
    throw new FeedError(
      "Binance answered " + response.status + (detail ? ": " + detail : ""),
      "server",
    );
  }
  return (await response.json()) as T;
}

export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};
// [openTime, open, high, low, close, volume, closeTime, quoteVolume, ...]
export type RawKline = [
  number,
  string,
  string,
  string,
  string,
  string,
  ...unknown[],
];
export const candle = (k: RawKline): Candle => ({
  time: k[0],
  open: Number(k[1]),
  high: Number(k[2]),
  low: Number(k[3]),
  close: Number(k[4]),
  volume: Number(k[5]),
});
export const klines = (
  id: string,
  interval: string,
  startTime: number,
  signal?: AbortSignal,
  limit = 1000,
) =>
  call<RawKline[]>(
    "klines",
    { symbol: pair(id), interval, startTime, limit },
    signal,
  ).then((rows) => rows.map(candle));

export type Filters = { tickSize: string; stepSize: string; status: string };
type SymbolInfo = {
  symbol: string;
  status: string;
  filters: { filterType: string; tickSize?: string; stepSize?: string }[];
};
export async function exchangeInfo(ids: string[], signal?: AbortSignal) {
  const { symbols } = await call<{ symbols: SymbolInfo[] }>(
    "exchangeInfo",
    { symbols: JSON.stringify(ids.map(pair)), showPermissionSets: "false" },
    signal,
  );
  return Object.fromEntries(
    symbols.map((s) => [
      coinOf(s.symbol),
      {
        status: s.status,
        tickSize:
          s.filters.find((f) => f.filterType === "PRICE_FILTER")?.tickSize ??
          "0.00000001",
        stepSize:
          s.filters.find((f) => f.filterType === "LOT_SIZE")?.stepSize ??
          "0.00000001",
      },
    ]),
  ) as Record<string, Filters>;
}

export type Day = {
  open: number;
  high: number;
  low: number;
  last: number;
  volume: number;
};
type RawDay = {
  symbol: string;
  openPrice: string;
  highPrice: string;
  lowPrice: string;
  lastPrice: string;
  volume: string;
};
// Statistics for the current UTC day, from midnight until now.
export async function tradingDay(ids: string[], signal?: AbortSignal) {
  const rows = await call<RawDay[]>(
    "ticker/tradingDay",
    { symbols: JSON.stringify(ids.map(pair)), type: "MINI" },
    signal,
  );
  return Object.fromEntries(
    rows.map((r) => [
      coinOf(r.symbol),
      {
        open: Number(r.openPrice),
        high: Number(r.highPrice),
        low: Number(r.lowPrice),
        last: Number(r.lastPrice),
        volume: Number(r.volume),
      },
    ]),
  ) as Record<string, Day>;
}

// One cheap call lists every symbol the exchange quotes. Batched calls fail
// as a whole on an unknown symbol, so only ask for pairs that exist.
export async function listed(ids: string[], signal?: AbortSignal) {
  const rows = await call<{ symbol: string }[]>("ticker/price", {}, signal);
  const known = new Set(rows.map((r) => r.symbol));
  return ids.filter((id) => known.has(pair(id)));
}

// Decimal places of an exchange increment such as "0.01000000".
export function decimals(step: string) {
  const [, fraction = ""] = step.split(".");
  return fraction.replace(/0+$/, "").length;
}

export type StreamKline = {
  e: "kline";
  s: string;
  k: { t: number; c: string; h: string; l: string; v: string; x: boolean };
};
export type StreamDepth = {
  lastUpdateId: number;
  bids: [string, string][];
  asks: [string, string][];
};
export const klineStream = (id: string) => pair(id).toLowerCase() + "@kline_1s";
export const depthStream = (id: string) =>
  pair(id).toLowerCase() + "@depth20@100ms";
