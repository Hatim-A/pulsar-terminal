import { useId } from "react";
import { useDesk, select, compareWith, tape } from "./store";
import { assets, dir, pct, price, quote, dayMove } from "./market";
import { benchmarks, openingQuote, performanceLine, quoteFor } from "./studies";

function IndexTrace({ id, tick }: { id: string; tick: number }) {
  const key = useId();
  const points = performanceLine(tape, id, tick, 0, 59);
  const values = points.map((s) => s.value);
  const lo = Math.min(...values),
    high = Math.max(...values);
  const y = (n: number) =>
    +(27 - (24 * (n - lo)) / (high - lo || 1)).toFixed(2);
  const path = values
    .map(
      (v, i) =>
        (i ? "L" : "M") +
        ((i * 98) / Math.max(1, values.length - 1)).toFixed(2) +
        " " +
        y(v),
    )
    .join(" ");
  return (
    <svg
      className="index-trace"
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={key} x2="0%" y2="100%">
          <stop stopColor="currentColor" stopOpacity=".38" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + " V32H0Z"} fill={"url(#" + key + ")"} />
      <path
        d={path}
        stroke="currentColor"
        fill="none"
        vectorEffect="non-scaling-stroke"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle
        r="2.5"
        fill="currentColor"
        cx={tick ? 98 : 0}
        cy={y(values.at(-1)!)}
      />
    </svg>
  );
}
export function Ticker() {
  const frame = useDesk((s) => s.frame),
    symbol = useDesk((s) => s.symbol);
  const current = useDesk((s) => (s.view === "Terminal" ? s.comparison : ""));
  const values = assets.slice(0, 12).map((s) => ({
    id: s.id,
    p: frame.quotes[s.id].p,
    v: dayMove(tape, s.id, frame.t),
  }));
  return (
    <div className="ticker">
      <div className="sim micro">
        <i />
        Simulated
      </div>
      <div className="benchmarks">
        {benchmarks.map(({ id }) => {
          const p = quoteFor(frame, id),
            v = (p / openingQuote(tape, id, frame.t) - 1) * 100;
          return (
            <button
              key={id}
              aria-pressed={current === id}
              title={"Compare " + symbol + " with " + id}
              onClick={() => compareWith(current === id ? "" : id)}
            >
              <div>
                <span>{id}</span>
                <b className="num">{price(p)}</b>
              </div>
              <div className={"index-change " + dir(v)}>
                <span className="num">{pct(v)}</span>
                <IndexTrace id={id} tick={frame.t} />
              </div>
            </button>
          );
        })}
      </div>
      <div className="tape">
        <div>
          {[0, 1].map((i) => (
            <div className="strip" key={i} aria-hidden={!!i}>
              {benchmarks.map(({ id }) => {
                const p = quoteFor(frame, id),
                  v = (p / openingQuote(tape, id, frame.t) - 1) * 100;
                return (
                  <button
                    className="compact-index"
                    key={id}
                    tabIndex={i ? -1 : 0}
                    onClick={() => compareWith(id)}
                  >
                    <strong>{id}</strong>
                    <span className="num">{price(p)}</span>
                    <span className={"num " + dir(v)}>{pct(v)}</span>
                  </button>
                );
              })}
              {values.map(({ id, p, v }) => (
                <button
                  key={id}
                  tabIndex={i ? -1 : 0}
                  onClick={() => select(id)}
                >
                  <strong>{id}</strong>
                  <span className="num">{quote(id, p)}</span>
                  <span className={"num " + dir(v)}>
                    {v >= 0 ? "▴" : "▾"} {pct(v)}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
