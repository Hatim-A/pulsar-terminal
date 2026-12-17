import {
  tickSize,
  toLots,
  toTicks,
  quoteInput,
  MAX_LOTS,
  amountInput,
  amount,
} from "./market";
import { useState } from "react";
import { ShieldCheck, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { linkExit, useDesk, tape } from "./store";
import { byId, money } from "./market";
import { inventory } from "./broker";
import { Logo, Last } from "./Common";
import { sampleSeries } from "./analytics";

const level = (id: string, mark: number, percent: number) =>
  quoteInput(id, Math.round(mark * (1 + percent / 100)));
export function Exits() {
  const symbol = useDesk((s) => s.symbol),
    account = useDesk((s) => s.account),
    frame = useDesk((s) => s.frame);
  const p = frame.quotes[symbol].p;
  const held = Math.min(inventory(account, symbol), MAX_LOTS);
  const [qty, size] = useState(amountInput(symbol, held)),
    [stop, setStop] = useState(() => level(symbol, p, -0.5)),
    [target, setTarget] = useState(() => level(symbol, p, 1)),
    [error, warn] = useState("");
  const lots = toLots(symbol, qty);
  const lo = toTicks(symbol, stop),
    hi = toTicks(symbol, target);
  const risk = (p - lo) * lots,
    reward = (hi - p) * lots;
  const valid =
    lo > 0 &&
    lo < p &&
    hi > p &&
    hi <= 1e8 &&
    lots > 0 &&
    lots <= held &&
    Number.isInteger(lots);
  const data = sampleSeries(
    Math.max(0, frame.t - 360),
    frame.t,
    (t) => tape[t].quotes[symbol].p,
    120,
  );
  const vals = data.map((d) => d.value);
  const min = Math.min(...vals, lo || p),
    range = Math.max(hi || p, ...vals) - min || 1;
  const y = (v: number) => 141 - (119 * (v - min)) / range;
  const path = vals
    .map(
      (v, i) =>
        (i ? "L" : "M") + (i * 240) / (vals.length - 1 || 1) + " " + y(v),
    )
    .join(" ");
  return (
    <form
      className="exit-form"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          linkExit(lots, lo, hi);
        } catch (err) {
          warn((err as Error).message);
        }
      }}
    >
      <div className="exit-symbol">
        <Logo id={symbol} size={34} />
        <div>
          <b>{symbol}</b>
          <small>{byId[symbol].name}</small>
        </div>
        <div className="ml-auto text-right">
          <strong className="num">
            $<Last id={symbol} p={p} />
          </strong>
          <small>{amount(symbol, held)} available</small>
        </div>
      </div>
      <div className="exit-plot">
        <svg
          viewBox="0 0 400 164"
          preserveAspectRatio="none"
          aria-label="Last 30 minutes and proposed exit prices"
          role="img"
        >
          <defs>
            <linearGradient id="exit-fill" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="var(--primary)" stopOpacity=".35" />
              <stop offset="1" stopColor="var(--primary)" stopOpacity=".03" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <path key={i} d={"M" + i * 40 + " 0V164"} stroke="var(--grid)" />
          ))}
          <path d={path + "V164H0Z"} fill="url(#exit-fill)" />
          <path
            d={path}
            stroke="var(--accent)"
            strokeWidth="1.75"
            fill="none"
            strokeLinejoin="round"
          />
          {valid &&
            [hi, lo].map((v, i) => (
              <g key={i} className={i ? "down" : "up"}>
                <rect
                  x="240"
                  width="160"
                  y={Math.min(y(p), y(v))}
                  height={Math.abs(y(p) - y(v))}
                  fill="currentColor"
                  opacity=".13"
                />
                <path
                  d={"M0 " + y(v) + "H400"}
                  stroke="currentColor"
                  strokeDasharray="3 3"
                  opacity=".6"
                />
                <path
                  d={"M240 " + y(p) + " L302 " + y(v) + " H400"}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  fill="none"
                  className="proposal"
                  pathLength="1"
                />
              </g>
            ))}
          <path
            d={"M0 " + y(p) + "H400"}
            stroke="var(--muted)"
            strokeDasharray="4 4"
            opacity=".7"
          />
          <circle cx="240" cy={y(p)} r="4" fill="var(--ink)" />
        </svg>
        <small>30m · {symbol}</small>
        {valid && (
          <>
            <span className="up" style={{ top: y(hi) / 1.64 + "%" }}>
              {money(reward)}
            </span>
            <span className="down" style={{ top: y(lo) / 1.64 + "%" }}>
              {money(-risk)}
            </span>
          </>
        )}
      </div>
      <div className="exit-quantity">
        <label>
          {symbol}
          <input
            aria-label="Exit quantity"
            type="number"
            min={byId[symbol].lot}
            max={amountInput(symbol, held)}
            step={byId[symbol].lot}
            required
            value={qty}
            onChange={(e) => size(e.target.value)}
          />
        </label>
        {[25, 50, 100].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() =>
              size(
                amountInput(symbol, Math.max(1, Math.floor((held * n) / 100))),
              )
            }
          >
            {n === 100 ? "Max" : n + "%"}
          </button>
        ))}
      </div>
      <div className="exit-levels">
        {[false, true].map((isTarget) => {
          const setPrice = isTarget ? setTarget : setStop;
          const name = isTarget ? "Take profit" : "Stop loss";
          return (
            <div key={name}>
              <label className={isTarget ? "up" : "down"}>
                {isTarget ? <ArrowUpRight /> : <ArrowDownRight />}
                {name}
                <input
                  type="number"
                  aria-label={name}
                  step={tickSize(symbol)}
                  min={tickSize(symbol)}
                  max={quoteInput(symbol, 1e8)}
                  required
                  value={isTarget ? target : stop}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </label>
              <div>
                {[0.5, 1, 2].map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() =>
                      setPrice(level(symbol, p, isTarget ? n : -n))
                    }
                  >
                    {isTarget ? "+" : "−"}
                    {n}%
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {valid ? (
        <div className="exit-ratio">
          Reward / risk<b className="num">{(reward / risk).toFixed(2)}×</b>
        </div>
      ) : (
        <div role="alert" className="down">
          Choose an available amount, a stop below market and a target above it.
        </div>
      )}
      <small>
        Changes are measured from the current price. The first fill cancels the
        other exit. A stop sells at available bids and can fill below your
        level.
      </small>
      {error && (
        <div className="down" role="alert">
          {error}
        </div>
      )}
      <button type="submit" className="enter-market" disabled={!valid}>
        <ShieldCheck size={17} />
        Link paper exits
      </button>
    </form>
  );
}
