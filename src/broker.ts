import {
  MICRO,
  MAX_LOTS,
  byId,
  bookAt,
  amount,
  compactUnits,
  units,
  type Frame,
} from "./market";

export type Side = "Buy" | "Sell";
export type Request = {
  symbol: string;
  side: Side;
  qty: number;
  limit?: number;
};
export type Order = Request & {
  id: number;
  tick: number;
  stop?: number;
  triggered?: boolean;
};
export type Entry = Order & {
  status: "Filled" | "Canceled";
  value: number;
  profit: number;
};
type Position = { qty: number; cost: number };
export type Account = {
  cash: number;
  positions: Record<string, Position>;
  realized: number;
  pending: Order[];
  history: Entry[];
  next: number;
};
export const STARTING_CASH = 100_000 * MICRO;
export const emptyAccount = (): Account => ({
  cash: STARTING_CASH,
  positions: {},
  pending: [],
  history: [],
  next: 1,
  realized: 0,
});
export function available(a: Account) {
  return a.pending.reduce(
    (c, o) => c - (o.side === "Buy" ? o.qty * o.limit! : 0),
    a.cash,
  );
}
export function inventory(a: Account, symbol: string) {
  return a.pending.reduce(
    (q, o) => q - (o.side === "Sell" && o.symbol === symbol ? o.qty : 0),
    a.positions[symbol]?.qty ?? 0,
  );
}
export function summary(a: Account, f: Frame) {
  let total = a.cash,
    open = 0;
  for (const [id, { cost, qty }] of Object.entries(a.positions)) {
    const value = qty * f.quotes[id].p;
    total += value;
    open += value - cost;
  }
  return { total, open, pnl: open + a.realized };
}
// The entered budget is a hard ceiling. A resting buy reserves its full
// limit value. A market buy may use different prices at each level.
export function lotsForBudget(
  symbol: string,
  budget: number,
  f: Frame,
  limit?: number,
) {
  if (!Number.isSafeInteger(budget) || budget < 1) return 0;
  if (limit !== undefined) {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1e8) return 0;
    return Math.min(MAX_LOTS, Math.floor(budget / limit));
  }
  let qty = 0;
  for (const { size, p } of bookAt(symbol, f).asks) {
    const take = Math.min(MAX_LOTS - qty, size, Math.floor(budget / p));
    qty += take;
    budget -= take * p;
    if (qty === MAX_LOTS || take < size) break;
  }
  return qty;
}
export function sizeFor(a: Account, r: Request, f: Frame, percent: number) {
  if (!Number.isFinite(percent) || percent <= 0 || percent > 100) return 0;
  if (r.side === "Buy")
    return lotsForBudget(
      r.symbol,
      Math.floor((available(a) * percent) / 100),
      f,
      r.limit,
    );
  const cap = Math.min(
    MAX_LOTS,
    Math.floor((inventory(a, r.symbol) * percent) / 100),
  );
  if (r.limit !== undefined)
    return Number.isSafeInteger(r.limit) && r.limit >= 1 && r.limit <= 1e8
      ? cap
      : 0;
  return Math.min(
    cap,
    bookAt(r.symbol, f).bids.at(-1)!.total,
  );
}
// Walk the displayed ladder. Each snapshot is independent and fills are all-or-none.
type Leg = { p: number; size: number; take: number };
function sweep(o: Request, f: Frame, legs?: Leg[]) {
  const book = bookAt(o.symbol, f);
  const buy = o.side === "Buy";
  let remaining = o.qty,
    value = 0;
  for (const l of buy ? book.asks : book.bids) {
    if (o.limit !== undefined && (buy ? l.p > o.limit : l.p < o.limit)) break;
    const take = Math.min(remaining, l.size);
    if (legs) legs.push({ p: l.p, size: l.size, take });
    value += take * l.p;
    remaining -= take;
    if (!remaining) return value;
  }
  return 0;
}
export function execution(o: Request, f: Frame) {
  return sweep(o, f);
}
// Reconstruct fills from the exact same immutable book as the matching engine.
export function explainFill(o: Entry, f: Frame) {
  if (o.status !== "Filled" || o.tick !== f.t)
    throw Error("Missing fill snapshot");
  const legs: Leg[] = [];
  const limit = o.triggered ? undefined : o.limit;
  const value = sweep({ ...o, limit }, f, legs);
  if (!value || o.value !== value)
    throw Error("Snapshot does not match execution");
  const sign = o.side === "Buy" ? 1 : -1;
  const best = legs[0].p;
  return {
    legs,
    best,
    value,
    slippage: sign * (value - best * o.qty),
    improvement:
      limit === undefined ? undefined : sign * (limit * o.qty - value),
  };
}
function record(a: Account, o: Order, tick: number, value = 0): Account {
  const positions = { ...a.positions };
  const { symbol, qty, side } = o;
  const old = positions[symbol] ?? { qty: 0, cost: 0 };
  let profit = 0,
    cash = a.cash;
  if (value && side === "Buy") {
    positions[symbol] = { qty: old.qty + qty, cost: old.cost + value };
    cash -= value;
  } else if (value) {
    // Round the sold proportion once, without an unsafe intermediate product.
    const basis = Number(
      (BigInt(old.cost) * BigInt(qty) + BigInt(old.qty) / 2n) / BigInt(old.qty),
    );
    profit = value - basis;
    cash += value;
    if (qty === old.qty) delete positions[symbol];
    else positions[symbol] = { qty: old.qty - qty, cost: old.cost - basis };
  }
  const entry: Entry = {
    ...o,
    tick,
    value,
    profit,
    status: value ? "Filled" : "Canceled",
  };
  return {
    ...a,
    cash,
    positions,
    realized: a.realized + profit,
    pending: a.pending.filter((x) => x.id !== o.id),
    history: [entry, ...a.history],
  };
}
// Name the rule a typed token amount breaks, so the ticket can say what to fix.
// An empty string means the parsed lot count is valid.
export function sizeIssue(symbol: string, text: string, lots: number) {
  if (Number.isSafeInteger(lots) && lots > 0 && lots <= MAX_LOTS) return "";
  const typed = text.trim(),
    value = Number(typed);
  if (!typed) return "Enter a " + symbol + " amount";
  if (lots > MAX_LOTS || value > units(symbol, MAX_LOTS))
    return (
      "Max " +
      compactUnits(symbol, MAX_LOTS).replace(/\.0+(?=\D*$)/, "") +
      " " +
      symbol +
      " per order"
    );
  if (!(value >= units(symbol, 1)))
    return "Min " + amount(symbol, 1) + " " + symbol;
  return "Use steps of " + amount(symbol, 1) + " " + symbol;
}
export function place(a: Account, r: Request, f: Frame): Account {
  if (!Object.hasOwn(byId, r.symbol) || !["Buy", "Sell"].includes(r.side))
    throw Error("Unknown instrument or side");
  if (!Number.isSafeInteger(r.qty) || r.qty < 1 || r.qty > MAX_LOTS)
    throw Error("Choose a valid coin amount");
  if (
    r.limit !== undefined &&
    (!Number.isSafeInteger(r.limit) || r.limit < 1 || r.limit > 1e8)
  )
    throw Error("Enter a valid limit price");
  const o = { ...r, id: a.next, tick: f.t };
  const value = execution(o, f);
  if (!value && !o.limit) throw Error("Insufficient depth for a full fill");
  if (o.side === "Buy" && (value || o.limit! * o.qty) > available(a))
    throw Error("Insufficient buying power");
  if (o.side === "Sell" && o.qty > inventory(a, o.symbol))
    throw Error("Insufficient token balance");
  const next = { ...a, next: a.next + 1 };
  return value
    ? record(next, o, f.t, value)
    : { ...next, pending: [...a.pending, o] };
}
export function match(a: Account, f: Frame) {
  for (const o of a.pending) {
    if (
      o.stop !== undefined &&
      (o.triggered || f.quotes[o.symbol].p <= o.stop)
    ) {
      const trigger = { ...o, triggered: true };
      const value = execution({ ...trigger, limit: undefined }, f);
      if (value) a = record(a, trigger, f.t, value);
      else if (!o.triggered)
        a = {
          ...a,
          pending: a.pending.map((p) => (p.id === o.id ? trigger : p)),
        };
      continue;
    }
    const value = execution(o, f);
    if (value) a = record(a, o, f.t, value);
  }
  return a;
}
export function cancel(a: Account, id: number, tick: number) {
  const o = a.pending.find((o) => o.id === id);
  return o ? record(a, o, tick) : a;
}
export function starter(frames: Frame[]) {
  return [
    ["BTC", 7500, 1050],
    ["SOL", 40000, 1620],
    ["DOGE", 400000, 2300],
  ].reduce<Account>(
    (a, [symbol, qty, t]) =>
      place(
        a,
        { symbol: String(symbol), qty: Number(qty), side: "Buy" },
        frames[Number(t)],
      ),
    emptyAccount(),
  );
}

// A live wallet opens with the same three positions, bought earlier in the
// session at real prices for about the same dollar amounts.
export function liveStarter(frames: Frame[]) {
  const buys: [string, number, number][] = [
    ["BTC", 7200, 0.36],
    ["SOL", 6600, 0.55],
    ["DOGE", 7300, 0.78],
  ];
  return buys.reduce<Account>((a, [symbol, dollars, at]) => {
    if (!byId[symbol]) return a;
    const f = frames[Math.floor((frames.length - 1) * at)];
    const qty = lotsForBudget(symbol, dollars * MICRO, f);
    return qty ? place(a, { symbol, qty, side: "Buy" }, f) : a;
  }, emptyAccount());
}

// A linked exit reserves the inventory once. Both legs share a single order ID.
export function protect(
  a: Account,
  symbol: string,
  qty: number,
  stop: number,
  target: number,
  f: Frame,
): Account {
  const mark = f.quotes[symbol]?.p;
  if (!byId[symbol] || !mark) throw Error("Choose an instrument");
  if (
    !Number.isSafeInteger(qty) ||
    qty < 1 ||
    qty > MAX_LOTS ||
    qty > inventory(a, symbol)
  )
    throw Error("Check token balance");
  if (!Number.isSafeInteger(stop) || stop < 1 || stop >= mark)
    throw Error("Stop must be below the current price");
  if (!Number.isSafeInteger(target) || target <= mark || target > 1e8)
    throw Error("Target must be above the current price");
  const order: Order = {
    id: a.next,
    tick: f.t,
    symbol,
    side: "Sell",
    qty,
    stop,
    limit: target,
  };
  return { ...a, pending: [...a.pending, order], next: a.next + 1 };
}
export function orderLabel(o: Order) {
  if (o.stop !== undefined) {
    if (o.triggered) return "Stop";
    if ("value" in o && o.value) return "Target";
    return "Linked exit";
  }
  return o.limit ? "Limit" : "Market";
}
