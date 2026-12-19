import { useId, useMemo, useState } from "react";
import {
  ChevronDown,
  Maximize,
  Minimize,
  X,
  ChartNoAxesCombined,
} from "lucide-react";
import { pct, time, dir, assets } from "./market";
import { useDesk, tape, set } from "./store";
import { benchmarks, performanceLine } from "./studies";

const colors = ["var(--accent)", "var(--blue)", "var(--gold)"];
const lineStyle = (value: number) => ({ top: value / 3 + "%" });
const elapsed = (tick: number) => time(tick, true) + " UTC";
function ComparisonPlot({
  symbols,
  window,
  changeStock,
}: {
  symbols: string[];
  window: number;
  changeStock: (peer: string) => void;
}) {
  const tick = useDesk((s) => s.frame.t),
    uid = useId();
  const [cursor, inspect] = useState<number | null>(null);
  const { series, levels } = useMemo(() => {
    const samples = symbols.map((name) =>
      performanceLine(tape, name, tick, window),
    );
    const values = samples.flatMap((s) => s.map((p) => p.value)),
      hi = Math.max(...values, 0),
      lo = Math.min(...values, 0);
    const unit = Math.max(
      0.01,
      Math.pow(10, Math.floor(Math.log10((hi - lo) / 4 || 0.01))),
    );
    const interval =
      ([1, 2, 2.5, 5, 10].find((x) => x * unit >= (hi - lo) / 5) ?? 10) * unit;
    const first = Math.floor(lo / interval),
      last = Math.max(first + 1, Math.ceil(hi / interval));
    const y = (v: number) =>
      +(
        277 -
        (254 * (v - first * interval)) / ((last - first) * interval)
      ).toFixed(2);
    const levels = Array.from({ length: last - first + 1 }, (_, i) => ({
      value: (first + i) * interval,
      y: y((first + i) * interval),
    }));
    const series = samples.map((row) => {
      const marks = row.map((p, i) => ({
        ...p,
        x: +((i * 1000) / Math.max(1, row.length - 1)).toFixed(2),
        y: y(p.value),
      }));
      const path = marks
        .map((p, i) => (i ? "L" : "M") + p.x + " " + p.y)
        .join(" ");
      return { marks, path };
    });
    return { series, levels };
  }, [symbols, tick, window]);
  const n = series[0].marks.length - 1,
    index = cursor === null ? n : Math.min(cursor, n);
  const sample = series[0].marks[index];
  const gap = sample.value - series[1].marks[index].value;
  const x = sample.x / 10 + "%";
  return (
    <>
      <div className="comparison-quotes">
        {series.map((s, i) => (
          <div key={i} style={{ "--series": colors[i] } as React.CSSProperties}>
            <label>
              <i />
              {symbols[i]}
              {i > 0 && (
                <>
                  <ChevronDown size={12} />
                  <select
                    aria-label={i === 1 ? "Benchmark" : "Peer coin"}
                    value={symbols[i]}
                    onChange={(e) =>
                      i === 1
                        ? set({ comparison: e.target.value })
                        : changeStock(e.target.value)
                    }
                  >
                    {(i === 1
                      ? benchmarks
                      : assets.filter((st) => st.id !== symbols[0])
                    ).map(({ id }) => (
                      <option key={id}>{id}</option>
                    ))}
                  </select>
                </>
              )}
            </label>
            <strong className="num">{pct(s.marks[index].value)}</strong>
          </div>
        ))}
      </div>
      <div className="compare-plot">
        <svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden>
          <defs>
            {colors.map((c, i) => (
              <linearGradient key={i} id={uid + i} x2="0%" y2="100%">
                <stop stopColor={c} stopOpacity={i === 0 ? ".34" : ".14"} />
                <stop stopColor={c} offset="100%" stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {levels.map(({ y, value }) => (
            <path
              key={y}
              d={"M0 " + y + "H1000"}
              stroke={value === 0 ? "var(--dim)" : "var(--grid)"}
              strokeDasharray={value === 0 ? "4 4" : ""}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {[0, 250, 500, 750, 1000].map((x) => (
            <path
              key={x}
              d={"M" + x + " 0V300"}
              stroke="var(--grid)"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {series.map(({ path }, i) => (
            <g key={symbols[i] + window} className="comparison-series">
              <path d={path + " V300H0Z"} fill={"url(#" + uid + i + ")"} />
              <path
                d={path}
                stroke={colors[i]}
                strokeWidth={i === 0 ? 2.15 : 1.6}
                pathLength="1"
                vectorEffect="non-scaling-stroke"
                fill="none"
                strokeLinejoin="round"
              />
            </g>
          ))}
        </svg>
        {levels.map(({ y, value }) => (
          <small key={y} className="compare-level num" style={lineStyle(y)}>
            {Number(value.toFixed(2))}%
          </small>
        ))}
        {(n === 0 ? [0] : [0, 0.25, 0.5, 0.75, 1]).map((k) => (
          <small
            key={k}
            className="compare-time num"
            style={{ left: k * 100 + "%", translate: -k * 100 + "% 0" }}
          >
            {time(series[0].marks[Math.round(k * n)].tick)}
          </small>
        ))}
        {cursor !== null && <i className="compare-guide" style={{ left: x }} />}
        {series.map(({ marks }, i) => (
          <i
            key={i}
            className="compare-node"
            style={{ left: x, ...lineStyle(marks[index].y), color: colors[i] }}
          />
        ))}
        <input
          type="range"
          aria-label="Inspect returns"
          min="0"
          max={n}
          value={index}
          aria-valuetext={
            elapsed(sample.tick) +
            " " +
            series
              .map((s, i) => symbols[i] + " " + pct(s.marks[index].value))
              .join(", ")
          }
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            inspect(
              Math.max(
                0,
                Math.min(n, Math.round((n * (e.clientX - r.left)) / r.width)),
              ),
            );
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") inspect(null);
          }}
          onChange={(e) => inspect(e.target.valueAsNumber)}
          onBlur={() => inspect(null)}
        />
      </div>
      <div className="compare-caption">
        <span>
          {symbols[0]} vs {symbols[1]}
        </span>
        <strong
          title="Return difference in percentage points"
          className={"num " + dir(gap)}
        >
          {gap > 0 ? "+" : ""}
          {gap.toFixed(2)} pp
        </strong>
        <button
          className="num"
          disabled={cursor === null}
          title="Return to latest"
          onClick={() => inspect(null)}
        >
          {elapsed(sample.tick)}
        </button>
      </div>
    </>
  );
}
export function Compare({
  expanded,
  expand,
}: {
  expanded: boolean;
  expand: (value: boolean) => void;
}) {
  const symbol = useDesk((s) => s.symbol),
    benchmark = useDesk((s) => s.comparison);
  const [period, choose] = useState(0),
    [peer, changePeer] = useState("BTC");
  const symbols = useMemo(
    () => [
      symbol,
      benchmark,
      peer === symbol ? (symbol === "DOGE" ? "BTC" : "DOGE") : peer,
    ],
    [symbol, benchmark, peer],
  );
  return (
    <div className="comparison">
      <div className="compare-toolbar">
        <ChartNoAxesCombined size={17} />
        <b>Compare</b>
        <div className="compact-tabs">
          {[
            [15, "15m"],
            [60, "1h"],
            [0, "Day"],
          ].map(([v, label]) => (
            <button
              key={v}
              className={period === v ? "chosen" : ""}
              aria-pressed={period === v}
              onClick={() => choose(Number(v))}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          className="icon ml-auto"
          title="Expand chart"
          onClick={() => expand(!expanded)}
        >
          {expanded ? <Minimize /> : <Maximize />}
        </button>
        <button
          className="icon"
          title="Close comparison"
          onClick={() => set({ comparison: "" })}
        >
          <X />
        </button>
      </div>
      <ComparisonPlot
        key={period}
        window={period}
        symbols={symbols}
        changeStock={changePeer}
      />
    </div>
  );
}
