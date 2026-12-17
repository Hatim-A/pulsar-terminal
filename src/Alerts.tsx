import { quote, quoteInput, toTicks, tickSize } from "./market";
import { useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  BellRing,
  BellPlus,
  X,
  Radio,
} from "lucide-react";
import { byId, dir, pct, dayMove } from "./market";
import { Logo, Last } from "./Common";
import { sampleSeries } from "./analytics";
import { useDesk, set, tape } from "./store";
import { armAlert } from "./priceActions";

function Preview({
  symbol,
  t,
  target,
}: {
  symbol: string;
  t: number;
  target: number;
}) {
  const points = sampleSeries(
    Math.max(0, t - 720),
    t,
    (index) => tape[index].quotes[symbol].p,
    165,
  );
  const values = points.map((pt) => pt.value);
  const mark = values[values.length - 1];
  const hi = Math.max(...values, target || mark),
    lo = Math.min(...values, target || mark);
  const y = (n: number) => 101 - ((n - lo) * 82) / (hi - lo || 1);
  const path = values
    .map(
      (v, i) =>
        (i ? "L" : "M") + (i * 285) / (values.length - 1 || 1) + " " + y(v),
    )
    .join(" ");
  const yTarget = y(target || mark);
  return (
    <div className="alert-preview">
      <svg
        viewBox="0 0 400 120"
        role="img"
        aria-label="Last hour of simulated trades and alert target"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="alert-haze" x2="0" y2="1">
            <stop stopColor="var(--primary)" stopOpacity=".46" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity=".025" />
          </linearGradient>
          <pattern
            id="alert-grid"
            patternUnits="userSpaceOnUse"
            width="40"
            height="30"
          >
            <path stroke="var(--grid)" fill="none" d="M40 0H0V30" />
          </pattern>
        </defs>
        <rect width="400" height="120" fill="url(#alert-grid)" />
        <path d={path + "V120H0Z"} fill="url(#alert-haze)" />
        <path
          d={path}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d={"M285 " + y(mark) + "H400"}
          stroke="var(--accent)"
          strokeDasharray="2 4"
        />
        {!!target && (
          <path
            d={"M0 " + yTarget + "H400"}
            stroke="var(--gold)"
            strokeDasharray="5 4"
          />
        )}
        <circle
          cx={t ? 285 : 0}
          cy={y(mark)}
          r="8"
          fill="var(--primary)"
          opacity=".28"
        />
        <circle cx={t ? 285 : 0} cy={y(mark)} r="3.4" fill="var(--accent)" />
      </svg>
      {!!target && (
        <span className="num" style={{ top: yTarget / 1.2 + "%" }}>
          <BellRing size={13} />${quote(symbol, target)}
        </span>
      )}
      {(!target || Math.abs(y(mark) - yTarget) > 23) && (
        <span className="num here" style={{ top: y(mark) / 1.2 + "%" }}>
          ${quote(symbol, mark)}
        </span>
      )}
    </div>
  );
}
export function Alerts() {
  const { symbol, frame, alerts, messages, replay } = useDesk();
  const p = frame.quotes[symbol].p,
    change = dayMove(tape, symbol, frame.t);
  const at = (v: number) => quoteInput(symbol, Math.round(p * (1 + v / 100)));
  const [threshold, value] = useState(() => at(1));
  const target = toTicks(symbol, threshold);
  const valid = target >= 1 && target <= 1e8;
  const locked = replay;
  const duplicate = alerts.some(
    (a) => a.symbol === symbol && a.threshold === target,
  );
  const distance = (target / p - 1) * 100;
  return (
    <div className="alerts">
      <div className="exit-symbol">
        <Logo id={symbol} size={36} />
        <div>
          <b>{symbol}</b>
          <small>{byId[symbol].name}</small>
        </div>
        <div className="ml-auto text-right">
          <strong className="num">
            $<Last id={symbol} p={p} />
          </strong>
          <small className={"num " + dir(change)}>{pct(change)}</small>
        </div>
      </div>
      <div className="alert-caption">
        <span>Last hour</span>
        <span>
          Target <b className="num">{valid ? pct(distance) : "—"}</b>
        </span>
      </div>
      <Preview symbol={symbol} t={frame.t} target={valid ? target : 0} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (armAlert(target)) value("");
        }}
      >
        <div className="alert-presets">
          {[-2, -1, -0.5, 0.5, 1, 2].map((v) => (
            <button
              key={v}
              type="button"
              disabled={locked}
              onClick={() => value(at(v))}
              className={"num " + (v < 0 ? "down" : "up")}
            >
              {v < 0 ? "" : "+"}
              {v}%
            </button>
          ))}
        </div>
        <div className="alert-inputs">
          <label className="num">
            {!valid ? "$" : target >= p ? "≥ $" : "≤ $"}
            <input
              aria-label="Target price ($)"
              type="number"
              required
              min={tickSize(symbol)}
              max={quoteInput(symbol, 1e8)}
              step={tickSize(symbol)}
              placeholder="Price"
              disabled={locked}
              value={threshold}
              onChange={(e) => value(e.target.value)}
            />
          </label>
          <button disabled={!valid || locked || duplicate}>
            <BellPlus size={16} />
            {duplicate ? "Alert active" : "Create alert"}
          </button>
        </div>
      </form>
      {locked && <p>Alerts are paused during replay.</p>}
      {alerts.length > 0 && (
        <div className="armed" aria-live="polite">
          <h4>
            Active alerts <span className="counter num">{alerts.length}</span>
          </h4>
          {alerts.map((a) => {
            const delta = (a.threshold / frame.quotes[a.symbol].p - 1) * 100;
            const Icon = a.above ? ArrowUpRight : ArrowDownRight;
            return (
              <div className="active-alert" key={a.symbol + "-" + a.threshold}>
                <Logo id={a.symbol} size={24} />
                <strong>{a.symbol}</strong>
                <span className="num">
                  {a.above ? "≥" : "≤"} ${quote(a.symbol, a.threshold)}
                </span>
                <span className={"num " + dir(delta)}>
                  <Icon size={13} />
                  {pct(delta)}
                </span>
                <button
                  className="icon"
                  title="Delete alert"
                  disabled={locked}
                  onClick={() => set({ alerts: alerts.filter((b) => b !== a) })}
                >
                  <X size={15} />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <div className="alert-feed">
        <h4>
          Activity
          <button onClick={() => set({ overlay: "news" })}>
            Market news <ArrowUpRight size={14} />
          </button>
        </h4>
        {messages.length ? (
          messages.map((message, i) => (
            <div key={i}>
              <Radio size={14} />
              <span>{message}</span>
            </div>
          ))
        ) : (
          <p>Price crossings, fills and news will appear here.</p>
        )}
      </div>
    </div>
  );
}
