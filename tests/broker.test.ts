import { expect, it } from "vitest";
import {
  STARTING_CASH,
  available,
  sizeFor,
  cancel,
  emptyAccount,
  match,
  place,
  inventory,
  summary,
  execution,
  sizeIssue,
  type Request,
} from "../src/broker";
import { depth, toLots } from "../src/market";
const at = (p: number) => ({ t: 1, quotes: { DOGE: { p, v: 100 } } });
const buy: Request = { symbol: "DOGE", qty: 10, side: "Buy" };
const sell: Request = { ...buy, side: "Sell" };
it("pays the ask and hits the bid across depth levels", () => {
  const f = at(10000);
  const { asks, bids } = depth("DOGE", 1, 10000);
  expect(execution({ ...buy, qty: asks[0].size + 1 }, f)).toEqual(
    asks[0].p * asks[0].size + asks[1].p,
  );
  expect(execution(sell, f)).toBe(10 * bids[0].p);
  expect(execution({ ...buy, limit: 10001, qty: asks[0].size + 1 }, f)).toBe(0);
});
it("reserves pending cash, prevents double spending, fills at a better price", () => {
  const a = place(
    { ...emptyAccount(), cash: 10_000_000 },
    { ...buy, qty: 1000, limit: 9900 },
    at(10000),
  );
  expect(available(a)).toBe(100000);
  expect(() => place(a, buy, at(10000))).toThrow(/buying power/);
  expect(match(a, at(9900))).toBe(a);
  const b = match(a, at(9890));
  expect(b.pending).toHaveLength(0);
  expect(b.positions.DOGE.cost).toBeLessThan(9900000);
  expect(available(b)).toBe(b.cash);
});
it("reserves inventory and releases on cancellation", () => {
  let a = place(emptyAccount(), buy, at(1000));
  a = place(a, { ...sell, limit: 1500 }, at(1200));
  expect(inventory(a, "DOGE")).toBe(0);
  expect(() => place(a, sell, at(1200))).toThrow(/balance/);
  expect(inventory(cancel(a, 2, 4), "DOGE")).toBe(10);
  expect(match(a, at(1501)).realized).toBe(4990);
});
it("accounts for weighted basis, partial exits, residual micro-USDT and realized losses", () => {
  const a = place(
    place(emptyAccount(), buy, at(999)),
    { ...buy, qty: 5 },
    at(1100),
  );
  const b = place(a, { ...sell, qty: 4 }, at(1201));
  expect(b.realized).toBe(4800 - Math.round((15505 * 4) / 15));
  expect(summary(b, at(1100)).pnl).toBe(4800 + 12100 - 15505);
  const c = place(b, { ...sell, qty: 11 }, at(901));
  expect(c.realized).toBe(-805);
  expect(summary(c, at(1))).toEqual({
    total: STARTING_CASH - 805,
    open: 0,
    pnl: -805,
  });
  expect(c.positions).toEqual({});
});
it("rejects invalid inputs", () => {
  for (const qty of [NaN, 0, -1, 20_000_001, 1.5])
    expect(() => place(emptyAccount(), { ...buy, qty }, at(1))).toThrow();
  expect(() => place(emptyAccount(), { ...buy, limit: 0 }, at(1))).toThrow();
});
it("immediately fills a marketable limit at the better ask and conserves net worth", () => {
  let a = place(emptyAccount(), { ...buy, limit: 18032 }, at(17999));
  expect(a.positions.DOGE.cost).toBe(180000);
  expect(a.pending).toHaveLength(0);
  for (let i = 0; i < 120; i++) {
    const f = at(17213 + ((i * 717) % 1500));
    a = place(a, { ...(i % 3 === 0 ? sell : buy), qty: 1 + (i % 5) }, f);
    expect(summary(a, f).total).toBe(STARTING_CASH + summary(a, f).pnl);
  }
});
it("releases reserved cash on cancellation and keeps the original order intact", () => {
  const a = place(emptyAccount(), { ...buy, limit: 2500 }, at(3000));
  const b = cancel(a, 1, 10);
  expect(available(b)).toBe(emptyAccount().cash);
  expect(a.pending).toHaveLength(1);
  expect(b.pending).toHaveLength(0);
  expect(b.history[0]).toMatchObject({
    status: "Canceled",
    limit: 2500,
    value: 0,
    tick: 10,
  });
});

import { protect, orderLabel } from "../src/broker";
const held = () => place(emptyAccount(), buy, at(9999));
it("reserves a linked exit only once and releases the pair on cancel", () => {
  const before = held(),
    a = protect(before, "DOGE", 7, 9900, 10300, at(10000));
  expect(inventory(a, "DOGE")).toBe(3);
  expect(inventory(before, "DOGE")).toBe(10);
  expect(() => place(a, { ...sell, qty: 4 }, at(10000))).toThrow(/balance/);
  expect(() => protect(a, "DOGE", 4, 9900, 10300, at(10000))).toThrow(
    /balance/,
  );
  const canceled = cancel(a, a.pending[0].id, 3);
  expect(inventory(canceled, "DOGE")).toBe(10);
  expect(match(canceled, at(8900))).toBe(canceled);
});
it("sells at the available bid after a gap below the stop and cancels the target", () => {
  const a = protect(held(), "DOGE", 7, 9900, 10300, at(10000));
  const b = match(a, at(9600));
  expect(b.pending).toHaveLength(0);
  expect(b.realized).toBe((9599 - 10000) * 7);
  expect(orderLabel(b.history[0])).toBe("Stop");
  expect(match(b, at(10500))).toBe(b);
  expect(summary(b, at(9600)).total).toBe(
    emptyAccount().cash + b.realized - 3 * 400,
  );
});
it("honors a target limit until the full bid is executable and fills once", () => {
  const a = protect(held(), "DOGE", 10, 9900, 10300, at(10000));
  expect(match(a, at(10300))).toBe(a);
  const b = match(a, at(10310));
  expect(b.realized).toBe(3090);
  expect(orderLabel(b.history[0])).toBe("Target");
  expect(match(b, at(9000))).toBe(b);
  expect(b.positions.DOGE).toBeUndefined();
});
it("rejects invalid price pairs, fractional lots and uncovered exits", () => {
  for (const [qty, stop, target] of [
    [1, 0, 10500],
    [2, 10000, 10300],
    [2, 9900, 10000],
    [2, 9900, Infinity],
    [0.2, 9700, 10300],
    [11, 9700, 10300],
  ]) {
    expect(() =>
      protect(held(), "DOGE", qty, stop, target, at(10000)),
    ).toThrow();
  }
});

import { journal } from "../src/journal";
it("exports open, canceled and filled orders without recognizing unfilled gains", () => {
  const linked = protect(held(), "DOGE", 5, 9500, 10100, at(10000));
  const sold = match(linked, at(10200));
  const open = place(sold, { ...buy, limit: 9800 }, at(10200));
  const rows = journal(open)
    .trim()
    .split("\r\n")
    .map((row) => row.split(","));
  expect(rows.every((r) => r.length === 13)).toBe(true);
  expect(rows[2].slice(-3)).toEqual(["0.10199000", "0.050995", "0.000995"]);
  expect(rows[3].slice(-3)).toEqual(["", "", ""]);
  expect(rows[3][6]).toBe("Open");
  expect(journal(cancel(open, 3, 4))).toContain("Limit,Canceled");
  expect(journal(linked)).not.toContain("Target,Filled");
});

it("sizes market orders across multiple levels using exact available micro-USDT", () => {
  const f = at(10000);
  const { asks } = depth("DOGE", f.t, 10000);
  const budget = asks[0].size * asks[0].p + asks[1].p * 3 - 1;
  const account = { ...emptyAccount(), cash: budget };
  const qty = sizeFor(account, buy, f, 100);
  expect(qty).toBe(asks[0].size + 2);
  expect(available(place(account, { ...buy, qty }, f))).toBe(asks[1].p - 1);
  expect(sizeFor({ ...account, cash: 2 * budget }, buy, f, 50)).toBe(qty);
  expect(sizeFor({ ...account, cash: 99 }, buy, f, 100)).toBe(0);
});
it("uses conservative limit reservations and floors fractional inventory", () => {
  const f = at(10000);
  const a = place(
    { ...emptyAccount(), cash: 10_000_000 },
    { ...buy, qty: 1000, limit: 9900 },
    f,
  );
  expect(sizeFor(a, { ...buy, limit: 9800 }, f, 50)).toBe(5);
  expect(sizeFor(a, { ...buy, limit: 0 }, f, 100)).toBe(0);
  expect(sizeFor(a, { ...buy, limit: 1 }, f, 100)).toBe(100000);
  const b = place(emptyAccount(), buy, f);
  const c = place(b, { ...sell, qty: 3, limit: 11000 }, f);
  expect(sizeFor(c, sell, f, 100)).toBe(7);
  expect(sizeFor(c, sell, f, 50)).toBe(3);
  expect(sizeFor(c, sell, f, 10)).toBe(0);
});
it("explains which rule a typed token amount breaks", () => {
  const issue = (id: string, text: string) =>
    sizeIssue(id, text, toLots(id, text));
  expect(issue("DOGE", "1000")).toBe("");
  expect(issue("DOGE", "2000000")).toBe("");
  expect(issue("DOGE", "")).toBe("Enter a DOGE amount");
  expect(issue("DOGE", "0")).toBe("Min 0.1 DOGE");
  expect(issue("DOGE", "-1")).toBe("Min 0.1 DOGE");
  expect(issue("DOGE", "0.05")).toBe("Min 0.1 DOGE");
  expect(issue("DOGE", "0.15")).toBe("Use steps of 0.1 DOGE");
  expect(issue("DOGE", "2000000.1")).toBe("Max 2M DOGE per order");
  expect(issue("DOGE", "999999999")).toBe("Max 2M DOGE per order");
  expect(issue("DOGE", "1e30")).toBe("Max 2M DOGE per order");
  expect(issue("PEPE", "15000")).toBe("Use steps of 10,000 PEPE");
  expect(issue("PEPE", "1e12")).toBe("Max 200B PEPE per order");
  expect(issue("BTC", "0.000001")).toBe("Min 0.00001 BTC");
  expect(issue("BTC", "201")).toBe("Max 200 BTC per order");
});
