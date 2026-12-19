import {
  compactUnits,
  amount,
  amountInput,
  MAX_LOTS,
  dayOpen,
  quote,
  quoteInput,
  tickSize,
  cashInput,
  toMicros,
} from "./market";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Minus,
  Plus,
  X,
  Layers,
  Waves,
  ShieldCheck,
  Box,
  ArrowLeftRight,
} from "lucide-react";
import {
  sizeFor,
  sizeIssue,
  orderLabel,
  available,
  execution,
  inventory,
  summary,
} from "./broker";
import { bookAt, price, money, dir, pct, byId, time } from "./market";
import {
  set,
  useDesk,
  select,
  submit,
  chooseSide,
  budgetIssue,
  request,
  inspectFill,
  removeOrder,
  tape,
  live,
} from "./store";
import { Logo, Last } from "./Common";

import { useShallow } from "zustand/react/shallow";
import { Readout, DepthRibbon } from "./Motion";
import { motion } from "framer-motion";
import { Landscape } from "./Landscape";
import "./ticket.css";

import { prefillLimit } from "./priceActions";

export function Book() {
  const [mode, toggle] = useState(false);
  const { symbol, frame } = useDesk(
    useShallow(({ symbol, frame }) => ({ symbol, frame })),
  );
  const p = frame.quotes[symbol].p;
  const book = bookAt(symbol, frame),
    { bids, asks } = book;
  // A newly selected live pair shows the model until its first book arrives.
  const waiting = live && frame.book?.id !== symbol;
  const [height, count] = useState(5);
  const rows = Math.min(height, asks.length, bids.length);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      count(
        Math.max(3, Math.min(12, Math.floor((e.contentRect.height - 42) / 42))),
      ),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);
  function levels(list: typeof bids, buy = false) {
    return (
      <div className={"levels " + (buy ? "bids" : "asks")}>
        {list.slice(0, rows).map(({ p, size, total }, i) => (
          <button
            key={i}
            className="bookline num"
            title={"Set limit at $" + quote(symbol, p)}
            onClick={() => prefillLimit(p, buy)}
          >
            <i
              style={{
                transform:
                  "scaleX(" +
                  Math.min(
                    0.99,
                    (0.92 * total) /
                      Math.max(asks[rows - 1].total, bids[rows - 1].total),
                  ).toFixed(4) +
                  ")",
              }}
            />
            <span className={buy ? "up" : "down"}>{quote(symbol, p)}</span>
            <span>{compactUnits(symbol, size)}</span>
            <span>{compactUnits(symbol, total)}</span>
          </button>
        ))}
      </div>
    );
  }
  const up = p >= dayOpen(tape, symbol, frame.t);
  return (
    <>
      <div className="heading">
        <Layers />
        Order book
        <button
          className="ml-auto flow-launch"
          title="Open order flow (7)"
          onClick={() => {
            set({ view: "Flow", editing: false });
            window.scrollTo(0, 0);
          }}
        >
          <Waves size={15} />
          <span>Flow</span>
        </button>
        <button
          className={"depth-btn " + (mode ? "chosen" : "")}
          aria-pressed={!!mode}
          onClick={() => toggle(!mode)}
        >
          <Box />
          3D Depth
        </button>
      </div>
      {mode ? (
        <Landscape />
      ) : (
        <>
          <div className="bookline labels">
            <span>Price · USDT</span>
            <span>{symbol}</span>
            <span>Total</span>
          </div>
          <div
            ref={ref}
            className={"ladder" + (waiting ? " waiting" : "")}
            data-long={byId[symbol].precision > 6}
            aria-busy={waiting}
          >
            {levels(asks)}
            <div className="spread flex items-center justify-between">
              <b
                className={
                  "num flex items-center gap-1 " + (up ? "up" : "down")
                }
              >
                <Readout value={p} label={quote(symbol, p)} />
                {up ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
              </b>
              <span>
                Spread{" "}
                <strong className="num">
                  {quote(symbol, asks[0].p - bids[0].p)}
                </strong>
              </span>
            </div>
            {levels(bids, true)}
          </div>
          <DepthRibbon book={book} onLimit={prefillLimit} />
          <div className="ratio num flex items-center gap-2">
            <span className="up">
              {Math.round(
                (bids[rows - 1].total /
                  (asks[rows - 1].total + bids[rows - 1].total)) *
                  100,
              )}
              %
            </span>
            <i className="share">
              <i
                style={{
                  transform:
                    "scaleX(" +
                    (
                      bids[rows - 1].total /
                      (asks[rows - 1].total + bids[rows - 1].total)
                    ).toFixed(4) +
                    ")",
                }}
              />
            </i>
            <span className="down">
              {100 -
                Math.round(
                  (bids[rows - 1].total /
                    (asks[rows - 1].total + bids[rows - 1].total)) *
                    100,
                )}
              %
            </span>
          </div>
        </>
      )}{" "}
    </>
  );
}
// A limit row can push the primary action behind the fixed mobile bar.
// Only move the ticket during an edit, and only when the whole panel fits.
function revealTicket(form: HTMLFormElement) {
  if (!matchMedia("(max-width:959px)").matches) return;
  requestAnimationFrame(() => {
    const panel = form.closest("section");
    if (!panel || !panel.isConnected) return;
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop ?? 0;
    const nav = document
      .querySelector(".mobile-nav")
      ?.getBoundingClientRect().top;
    const bottom = Math.min(
      nav ?? innerHeight - 64,
      top + (viewport?.height ?? innerHeight),
    );
    const rect = panel.getBoundingClientRect();
    if (
      rect.height + 12 > bottom - top ||
      (rect.top >= top && rect.bottom <= bottom - 6)
    )
      return;
    const overlap = rect.top + rect.height / 2 - (bottom + top) / 2;
    window.scrollBy({
      top: overlap,
      behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
        ? "instant"
        : "smooth",
    });
  });
}

export function Ticket() {
  const s = useDesk();
  const { symbol, kind, side, qty, limit, account, frame, replay } = s;
  const buy = side === "Buy",
    power = available(account),
    p = frame.quotes[symbol].p;
  const draft = request(s);
  const spending = buy && s.budget !== null;
  const sizeField = useRef<HTMLInputElement>(null);
  const validQty =
    Number.isInteger(draft.qty) && draft.qty > 0 && draft.qty <= MAX_LOTS;
  const valid =
    validQty &&
    (draft.limit === undefined ||
      (Number.isInteger(draft.limit) && draft.limit > 0 && draft.limit <= 1e8));
  const { asks, bids } = bookAt(symbol, frame);
  const fill = valid ? execution(draft, frame) : 0;
  // Marketable limits can improve on the limit. Otherwise show the resting reservation.
  const value = valid ? fill || (draft.limit ?? 0) * draft.qty : 0;
  const owned = inventory(account, symbol);
  const used = buy ? value : valid ? draft.qty : 0;
  const funds = buy ? power : owned;
  const over = used > funds || (spending && toMicros(s.budget!) > power);
  const utilization = used ? (funds ? (100 * used) / funds : 100) : 0;
  const fillPrice = fill ? "$" + quote(symbol, fill / draft.qty) : "";
  const warning = over
    ? buy
      ? "Insufficient buying power"
      : "Insufficient " + symbol + " balance"
    : "";
  const switchUnit = (asCash: boolean) => {
    if (asCash !== spending) {
      const cap = valid && draft.limit ? draft.limit * draft.qty : value;
      if (asCash) set({ budget: cap ? cashInput(cap) : "" });
      else
        set({
          budget: null,
          qty: validQty ? amountInput(symbol, draft.qty) : "",
        });
    }
    requestAnimationFrame(() => {
      sizeField.current?.focus({ preventScroll: true });
      sizeField.current?.select();
    });
  };
  const issue =
    budgetIssue(s, draft) ||
    (!validQty
      ? sizeIssue(symbol, qty, draft.qty)
      : !valid
        ? "Enter a valid limit price"
        : !fill && kind === "Market"
          ? "Insufficient book depth"
          : warning);
  const step = (n: number) =>
    set({
      qty: amountInput(
        symbol,
        Math.min(MAX_LOTS, Math.max(1, (draft.qty || 0) + n)),
      ),
    });

  return (
    <>
      <div className="heading ticket-title">
        <ArrowLeftRight />
        Order entry
        <span className="micro paper">Spot</span>
        {owned > 0 && (
          <button
            className="exit-btn"
            disabled={replay}
            title="Link exits"
            onClick={() => set({ overlay: "exits" })}
          >
            <ShieldCheck />
            Exits
          </button>
        )}
      </div>
      <form
        className="ticket"
        onFocusCapture={(event) => {
          if (event.target.matches("input,select"))
            revealTicket(event.currentTarget);
        }}
        data-long={byId[symbol].precision > 6}
        data-side={side}
        data-sizing={spending ? "quote" : "coin"}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="seg flex" data-side={side}>
          {(["Buy", "Sell"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={v === side}
              title={
                v === "Buy"
                  ? "Buy · Best ask $" + quote(symbol, asks[0].p)
                  : "Sell · Best bid $" + quote(symbol, bids[0].p)
              }
              className={v === side ? (buy ? "buy" : "sell") : ""}
              onClick={() => chooseSide(v)}
            >
              {v === side && (
                <motion.i
                  className="segmented-bg"
                  layoutId="trade-side"
                  transition={{ type: "spring", stiffness: 440, damping: 32 }}
                />
              )}
              <span>
                {v === "Buy" ? <ArrowUpRight /> : <ArrowDownRight />}
                {v}
                <b className="num side-price">
                  {quote(symbol, v === "Buy" ? asks[0].p : bids[0].p)}
                </b>
              </span>
            </button>
          ))}
        </div>
        <div className="flex gap-3 order-fields">
          <label className="flex-1">
            Order type
            <div className="field">
              <select
                aria-label="Order type"
                value={kind}
                onChange={(e) => {
                  set({
                    kind: e.target.value as typeof kind,
                    limit: quoteInput(symbol, p),
                  });
                  if (e.currentTarget.form) revealTicket(e.currentTarget.form);
                }}
              >
                <option>Market</option>
                <option>Limit</option>
              </select>
              <ChevronDown size={14} />
            </div>
          </label>
          <div className="size-field flex-1">
            {buy ? (
              <div
                className="unit-picker"
                role="group"
                aria-label="Order size unit"
              >
                <button
                  type="button"
                  aria-pressed={!spending}
                  onClick={() => switchUnit(false)}
                  title={"Enter a quantity in " + symbol}
                >
                  {symbol}
                </button>
                <button
                  type="button"
                  aria-pressed={spending}
                  onClick={() => switchUnit(true)}
                  title="Set a maximum spend in USDT"
                >
                  USDT
                </button>
              </div>
            ) : (
              <span className="sell-label">
                <span className="qty-caption">Quantity · </span>
                {symbol}
              </span>
            )}
            <div className="field">
              {spending ? (
                <input
                  key="quote"
                  ref={sizeField}
                  type="text"
                  inputMode="decimal"
                  required
                  aria-label="USDT budget"
                  title="Maximum spend in USDT, rounded down to a whole trading increment"
                  placeholder="Budget"
                  value={s.budget ?? ""}
                  onChange={(e) =>
                    set({ budget: e.target.value.replace(",", ".") })
                  }
                />
              ) : (
                <>
                  <button
                    type="button"
                    aria-label="Decrease"
                    onClick={() => step(-1)}
                  >
                    <Minus />
                  </button>
                  <input
                    key="coin"
                    ref={sizeField}
                    type="number"
                    inputMode="decimal"
                    min={byId[symbol].lot}
                    max={amountInput(symbol, MAX_LOTS)}
                    step={byId[symbol].lot}
                    required
                    aria-label="Quantity"
                    value={qty}
                    onChange={(e) => set({ qty: e.target.value })}
                  />
                  <button
                    type="button"
                    aria-label="Increase"
                    onClick={() => step(1)}
                  >
                    <Plus />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        {kind === "Limit" && (
          <label className="limit-row flex items-center justify-between">
            Limit price ($)
            <span className="field w-1/2">
              <input
                aria-label="Limit price"
                type="number"
                step={tickSize(symbol)}
                min={tickSize(symbol)}
                value={limit}
                required
                onChange={(e) => set({ limit: e.target.value })}
              />
            </span>
          </label>
        )}
        <div className="presets" role="group" aria-label="Size paper order">
          {[10, 25, 50, 100].map((portion) => {
            const portionLots = sizeFor(account, draft, frame, portion);
            const cap = Math.floor((power * portion) / 100);
            return (
              <button
                type="button"
                key={portion}
                disabled={!portionLots || replay}
                title={
                  portion +
                  "% of " +
                  (buy ? "buying power" : "token balance") +
                  " · " +
                  amount(symbol, portionLots) +
                  " " +
                  symbol
                }
                onClick={() =>
                  spending
                    ? set({ budget: cashInput(cap) })
                    : set({ qty: amountInput(symbol, portionLots) })
                }
              >
                {portion === 100 ? "Max" : portion + "%"}
              </button>
            );
          })}
        </div>
        <div className={"costs" + (over ? " over" : "")}>
          <div>
            {buy ? "Buying power" : "Available " + symbol}
            <span>{buy ? "$" + price(power) : amount(symbol, owned)}</span>
          </div>
          <div
            title={
              fillPrice ? "Estimated average fill " + fillPrice : undefined
            }
          >
            {over ? (
              buy ? (
                "Over budget"
              ) : (
                "Oversell"
              )
            ) : (
              <>
                {valid && !fill && kind === "Limit"
                  ? buy
                    ? "USDT reserved"
                    : "Limit value"
                  : "Est. total"}{" "}
                {fillPrice && (
                  <small className="fill-price">@ {fillPrice}</small>
                )}
              </>
            )}
            <span>{value ? "$" + price(value) : "—"}</span>
          </div>
          <div
            className="sizing-meter"
            title={
              warning ||
              utilization.toFixed(1) +
                "% of " +
                (buy ? "buying power" : "token balance")
            }
          >
            <i
              style={{
                transform: "scaleX(" + Math.min(1, utilization / 100) + ")",
              }}
            />
          </div>
        </div>
        <button
          disabled={replay || s.editing || !!issue}
          title={
            spending
              ? "Buys as many whole lots as your USDT budget allows"
              : undefined
          }
          className={"trade " + (buy ? "" : "red")}
        >
          {replay ? (
            "Replay · Read only"
          ) : s.editing ? (
            "Finish layout first"
          ) : issue ? (
            issue
          ) : (
            <>
              {side +
                " " +
                (valid ? amount(symbol, draft.qty) + " " : "") +
                symbol}
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
    </>
  );
}
export function Portfolio() {
  const {
    tab,
    account: a,
    frame,
    replay,
  } = useDesk(
    useShallow(({ tab, account, frame, replay }) => ({
      tab,
      account,
      frame,
      replay,
    })),
  );
  const { pnl } = summary(a, frame);
  const positions = Object.entries(a.positions).reverse();
  const largest = Math.max(
    1,
    ...positions.map(([id, pos]) =>
      Math.abs(frame.quotes[id].p * pos.qty - pos.cost),
    ),
  );
  const rows = tab === 1 ? a.pending : a.history;
  return (
    <>
      <div className="heading tabs">
        {["Positions", "Open orders", "History"].map((t, i) => (
          <button
            key={t}
            className={tab === i ? "active" : ""}
            onClick={() => set({ tab: i })}
          >
            {t}{" "}
            {i < 2 && <small>{i ? a.pending.length : positions.length}</small>}
          </button>
        ))}
        <span className="ml-auto text-xs muted flex items-center gap-2">
          Total P&L{" "}
          <b className={"num " + dir(pnl)}>
            <Readout value={pnl} label={money(pnl)} />
          </b>
        </span>
      </div>
      <div className="tablewrap">
        <table className={tab ? "orders" : "positions"}>
          <thead>
            <tr>
              {(tab
                ? [
                    "Symbol",
                    "Side",
                    "Qty",
                    "Type",
                    tab === 1 ? "Limit" : "Avg. fill",
                    "Time",
                    tab === 1 ? "" : "Status",
                  ]
                : [
                    "Symbol",
                    "Qty",
                    "Avg. price",
                    "Last price",
                    "Mkt. value",
                    "P&L ($)",
                    "P&L (%)",
                  ]
              ).map((field) => (
                <th key={field}>{field}</th>
              ))}
            </tr>
          </thead>
          <tbody key={tab}>
            {tab === 0
              ? positions.map(([id, { qty, cost }]) => {
                  const p = frame.quotes[id].p,
                    v = qty * p,
                    pl = v - cost;
                  return (
                    <tr key={id}>
                      <td>
                        <button onClick={() => select(id)}>
                          <Logo id={id} size={21} />
                          {id}
                        </button>
                        <button
                          className={
                            "shield " +
                            (a.pending.some((o) => o.symbol === id && o.stop)
                              ? "covered"
                              : "")
                          }
                          title={"Link exits for " + id}
                          aria-label={"Link exits for " + id}
                          disabled={replay || !inventory(a, id)}
                          onClick={() => {
                            select(id);
                            set({ overlay: "exits" });
                          }}
                        >
                          <ShieldCheck size={14} />
                        </button>
                      </td>
                      <td>{compactUnits(id, qty)}</td>
                      <td>{quote(id, cost / qty)}</td>
                      <td>
                        <Last id={id} p={p} />
                      </td>
                      <td>{price(v)}</td>
                      <td className={dir(pl)}>
                        <span className="position-profit">
                          <span className="pl-meter" aria-hidden>
                            <i
                              style={{
                                transform:
                                  "scaleX(" +
                                  Math.min(1, Math.abs(pl) / largest).toFixed(
                                    4,
                                  ) +
                                  ")",
                              }}
                            />
                          </span>
                          {money(pl)}
                        </span>
                      </td>
                      <td className={dir(pl)}>{pct((pl / cost) * 100)}</td>
                    </tr>
                  );
                })
              : rows.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <button onClick={() => select(o.symbol)}>
                        <Logo id={o.symbol} size={21} />
                        {o.symbol}
                      </button>
                    </td>
                    <td className={o.side === "Buy" ? "up" : "down"}>
                      {o.side}
                    </td>
                    <td title={amount(o.symbol, o.qty)}>
                      {compactUnits(o.symbol, o.qty)}
                    </td>
                    <td>{orderLabel(o)}</td>
                    <td>
                      {o.stop && !("value" in o) ? (
                        <span className="linked-prices">
                          <span className="up">
                            TP {quote(o.symbol, o.limit!)}
                          </span>
                          <span className="down">
                            SL {quote(o.symbol, o.stop)}
                          </span>
                        </span>
                      ) : "value" in o ? (
                        o.value ? (
                          quote(o.symbol, Number(o.value) / o.qty)
                        ) : (
                          "—"
                        )
                      ) : (
                        quote(o.symbol, o.limit!)
                      )}
                    </td>
                    <td>{time(o.tick, true)}</td>
                    <td>
                      {"status" in o ? (
                        o.status === "Filled" ? (
                          <button
                            className="open-fill"
                            title={"View fill #" + o.id}
                            onClick={() => inspectFill(o.id)}
                          >
                            Filled <ChevronRight size={12} />
                          </button>
                        ) : (
                          String(o.status)
                        )
                      ) : (
                        <button
                          disabled={replay}
                          onClick={() => removeOrder(o.id)}
                        >
                          Cancel <X size={12} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
        {!(tab ? rows : positions).length && (
          <div className="muted text-center p-5 text-sm">
            No {["positions", "open orders", "order history"][tab]}
          </div>
        )}
      </div>
    </>
  );
}
