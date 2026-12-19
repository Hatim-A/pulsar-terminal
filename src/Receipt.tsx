import { quote, amount as quantity, byId } from "./market";
import { memo } from "react";
import { BadgeCheck, RotateCcw, ChartCandlestick } from "lucide-react";
import { select, seek, set, tape, useDesk, fillFrame } from "./store";
import { explainFill, orderLabel, type Entry } from "./broker";
import { time, price, money, dir } from "./market";
import { flowWindow } from "./flow";
import { Logo } from "./Common";
import "./receipt.css";

const amount = (n: number) => "$" + price(n);
// The trace stops at the execution tick. The dashed rule is the actual
// weighted price of the fill, which can sit outside the last-trade range.
function FillTrace({ entry }: { entry: Entry }) {
  const { tick, symbol, value, qty } = entry;
  const first = Math.max(0, tick - 60);
  const points = flowWindow(tape, symbol, first, tick);
  const avg = value / qty;
  const marks = points.map((q) => q.p);
  const low = Math.min(avg, ...marks);
  const high = Math.max(avg, ...marks);
  const y = (v: number) => 76 - (64 * (v - low)) / Math.max(1, high - low);
  const coords = points.map(
    (q) => 300 - (tick - q.tick) * 5 + " " + y(q.p).toFixed(2),
  );
  const line = "M" + coords.join("L");
  const end = y(points.at(-1)!.p);
  return (
    <div className="fill-trace">
      <svg
        viewBox="0 0 400 90"
        role="img"
        aria-label={
          "Last trades from " +
          time(first, true) +
          " until fill. Average " +
          "$" +
          quote(symbol, avg, 2)
        }
      >
        <defs>
          <linearGradient id="fillPrice" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="var(--accent)" stopOpacity=".32" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 60, 120, 180, 240, 300].map((x) => (
          <path key={x} d={"M" + x + " 3V88"} stroke="var(--border)" />
        ))}
        <path
          d={line + "V90 H" + (300 - (tick - first) * 5) + "Z"}
          fill="url(#fillPrice)"
        />
        <path
          d={line}
          className="trace-stroke"
          pathLength={1}
          stroke="var(--accent)"
          fill="none"
          strokeLinejoin="round"
          strokeWidth="2.1"
        />
        <g transform={"translate(0," + y(avg) + ")"}>
          <path
            d="M0 0H315"
            stroke="var(--up)"
            opacity=".82"
            strokeDasharray="4 4"
          />
          <rect
            x="315"
            width="85"
            y="-11"
            height="22"
            rx="5"
            fill="var(--up)"
            opacity=".13"
          />
          <text
            x="357"
            textAnchor="middle"
            y="4"
            fontFamily="var(--mono)"
            fontSize={byId[symbol].precision > 6 ? 9 : 12.5}
            fontWeight="600"
            fill="var(--up)"
          >
            {quote(symbol, avg, 2)}
          </text>
        </g>
        <circle cx="300" cy={end} r="8.5" fill="var(--accent)" opacity=".24" />
        <circle
          cx="300"
          cy={end}
          r="3.8"
          fill="var(--ink)"
          stroke="var(--accent)"
          strokeWidth="1.6"
        />
      </svg>
      <div className="trace-label">
        <span>Last price</span>
        <span>Average fill</span>
        <time>
          {time(first, true)} – {time(tick, true)}
        </time>
      </div>
    </div>
  );
}

const Details = memo(function Details({ entry }: { entry: Entry }) {
  const { symbol, tick, id, side, qty, value, profit } = entry;
  const { legs, best, slippage, improvement } = explainFill(
    entry,
    fillFrame(id, tick),
  );
  const buy = side === "Buy";
  const go = (replay: boolean) => {
    select(symbol);
    set({ comparison: "", editing: false, focusMode: false });
    if (replay) {
      set({ view: "Flow", playing: false });
      seek(tick);
    }
    window.scrollTo(0, 0);
  };
  return (
    <article className="receipt" data-tick={tick} data-value={value}>
      <div className="receipt-title">
        <Logo id={symbol} size={40} />
        <div>
          <h3>
            {side} {quantity(symbol, qty)} {symbol}
          </h3>
          <small>
            {orderLabel(entry)} · {time(tick, true)} UTC
          </small>
        </div>
        <div className="receipt-id">
          <b className="up">
            <BadgeCheck size={15} /> Filled
          </b>
          <small className="num">#{String(id).padStart(5, "0")}</small>
        </div>
      </div>
      <FillTrace entry={entry} />
      <div className="receipt-totals">
        <div>
          <small>Average fill</small>
          <b className="num">${quote(symbol, value / qty, 2)}</b>
        </div>
        <div>
          <small>{buy ? "Total cost" : "Proceeds"}</small>
          <b className="num">{amount(value)}</b>
        </div>
      </div>
      <div className="receipt-levels">
        <div>
          <span>{buy ? "Ask" : "Bid"} price</span>
          <span>Amount</span>
          <span>Value</span>
        </div>
        {legs.map(({ p, take }, i) => (
          <div
            key={p}
            className="receipt-leg num"
            data-qty={take}
            data-price={p}
          >
            <i
              style={{
                width: (take / qty) * 100 + "%",
                animationDelay: i * 45 + "ms",
              }}
            />
            <span>{"$" + quote(symbol, p)}</span>
            <span>{quantity(symbol, take)}</span>
            <span>{amount(p * take)}</span>
          </div>
        ))}
      </div>
      <div className="receipt-lines">
        <div>
          Best {buy ? "ask" : "bid"}
          <b>{"$" + quote(symbol, best)}</b>
        </div>
        <div title="Total difference from filling every unit at the best displayed quote">
          Cost beyond best price<b>{amount(slippage)}</b>
        </div>
        {improvement !== undefined && (
          <div>
            Saved vs. {"$" + quote(symbol, entry.limit!)} limit
            <b className="up">{amount(improvement)}</b>
          </div>
        )}
        {entry.triggered && (
          <div>
            Stop trigger<b>{"$" + quote(symbol, entry.stop!)}</b>
          </div>
        )}
        {!buy && (
          <div>
            Realized P&amp;L<b className={dir(profit)}>{money(profit)}</b>
          </div>
        )}
      </div>
      <div className="receipt-actions">
        <button onClick={() => go(true)}>
          <RotateCcw size={15} />
          Replay fill in Flow
        </button>
        <button onClick={() => go(false)}>
          <ChartCandlestick size={16} />
          Chart
        </button>
      </div>
    </article>
  );
});
export function Receipt() {
  const entry = useDesk((s) =>
    s.account.history.find((o) => o.id === s.receipt),
  );
  return entry?.status === "Filled" ? <Details entry={entry} /> : null;
}
