import { compactUnits } from "./market";
import {
  useState,
  useLayoutEffect,
  useEffect,
  useRef,
  useMemo,
  type RefObject,
} from "react";
import type { IChartApi, ISeriesApi, UTCTimestamp } from "lightweight-charts";
import { X, Zap, RotateCcw, Ruler } from "lucide-react";
import { byId, start, pct, dir, time, type Bar } from "./market";
import { seek, tape, useDesk } from "./store";
import { measure } from "./studies";
import { wire } from "./events";

export type Projector = RefObject<{
  chart: IChartApi;
  main: ISeriesApi<"Line"> | ISeriesApi<"Candlestick">;
} | null>;
export function useProjection(plot: Projector) {
  const [, refresh] = useState(0);
  useEffect(() => {
    const p = plot.current;
    if (!p) return;
    const scale = p.chart.timeScale();
    let raf = 0;
    const draw = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          refresh((n) => n + 1);
        });
    };
    scale.subscribeVisibleLogicalRangeChange(draw);
    scale.subscribeSizeChange(draw);
    draw();
    return () => {
      cancelAnimationFrame(raf);
      if (p !== plot.current) return;
      scale.unsubscribeVisibleLogicalRangeChange(draw);
      scale.unsubscribeSizeChange(draw);
    };
  }, [plot]);
}
export function Events({
  plot,
  interval,
}: {
  plot: Projector;
  interval: number;
}) {
  const symbol = useDesk((s) => s.symbol),
    t = useDesk((s) => s.frame.t);
  const [active, open] = useState(-1);
  const container = useRef<HTMLDivElement>(null);
  const events = useMemo(
    () =>
      wire(tape, t).filter(
        (e) =>
          (!e.id || e.id === symbol) &&
          (e.sector === undefined || e.sector === byId[symbol].sector),
      ),
    [t, symbol],
  );
  useProjection(plot);
  useEffect(() => {
    if (active === -1) return;
    const close = (e: PointerEvent) => {
      if (!container.current?.contains(e.target as Node)) open(-1);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") open(-1);
    };
    addEventListener("pointerdown", close);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("pointerdown", close);
      removeEventListener("keydown", key);
    };
  }, [active]);
  const [positions, locate] = useState<
    { id: number; x: number; height: number }[]
  >([]);
  // Read the committed chart only. LWC replaces it when interval or theme changes.
  useLayoutEffect(() => {
    const chart = plot.current?.chart;
    if (!chart) return;
    const { width, height } = chart.paneSize();
    const list: typeof positions = [];
    for (const item of events) {
      const timestamp =
        start + Math.floor(item.tick / (12 * interval)) * interval * 60;
      const x = chart.timeScale().timeToCoordinate(timestamp as UTCTimestamp);
      if (
        x !== null &&
        x >= 12 &&
        x < width - 11 &&
        !list.some((p) => Math.abs(x - p.x) < 23)
      )
        list.push({ id: item.tick, x, height });
    }
    if (
      positions.length !== list.length ||
      positions.some(
        (p, i) =>
          p.x !== list[i].x ||
          p.id !== list[i].id ||
          p.height !== list[i].height,
      )
    )
      locate(list);
  });
  return (
    <div className="chart-news" ref={container}>
      {positions.map(({ id, x, height }) => {
        const item = events.find((e) => e.tick === id);
        if (!item) return null;
        const end = Math.min(t, id + 60),
          v =
            (tape[end].quotes[symbol].p / tape[id - 1].quotes[symbol].p - 1) *
            100;
        return (
          <div key={id}>
            <button
              className={"news-point " + (item.crash ? "shock" : "")}
              title={item.headline}
              aria-label={"Inspect news: " + item.headline}
              aria-expanded={active === id}
              style={{ left: x, top: height - 19 }}
              onClick={() => open(id === active ? -1 : id)}
            >
              <Zap size={13} fill="currentColor" />
            </button>
            {active === id && (
              <div
                className="news-note"
                style={{
                  left:
                    "clamp(min(49%,128px)," + x + "px,max(51%,100% - 128px))",
                  top: height - 36,
                }}
              >
                <div>
                  <Zap size={12} />
                  {item.tag} · {time(id, true)} UTC{" "}
                  <button
                    className="ml-auto"
                    title="Close event"
                    onClick={() => open(-1)}
                  >
                    <X size={14} />
                  </button>
                </div>
                <strong>{item.headline}</strong>
                <div className="event-reaction">
                  {symbol} · {end - id === 60 ? "5 min" : "since release"}
                  <b className={"num " + dir(v)}>{pct(v)}</b>
                </div>
                <button
                  onClick={() => {
                    open(-1);
                    seek(id);
                  }}
                >
                  <RotateCcw size={12} />
                  Replay event
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

type Range = { from?: number; to?: number; fixed?: boolean };
type Box = {
  x: number;
  y: number;
  endX: number;
  endY: number;
  width: number;
  height: number;
};
export function MeasureTool({
  plot,
  bars,
  exit,
}: {
  plot: Projector;
  bars: Bar[];
  exit: () => void;
}) {
  const symbol = useDesk((s) => s.symbol);
  const [range, mark] = useState<Range>({});
  const [box, position] = useState<Box>();
  const { from, to, fixed } = range;
  const measurement = useMemo(
    () => (from === undefined ? undefined : measure(bars, from, to ?? from)),
    [bars, from, to],
  );
  useProjection(plot);
  useLayoutEffect(() => {
    const p = plot.current;
    if (!p || !measurement) return;
    const { a, b } = measurement,
      scale = p.chart.timeScale();
    const x = scale.timeToCoordinate(a.time as UTCTimestamp),
      endX = scale.timeToCoordinate(b.time as UTCTimestamp);
    const y = p.main.priceToCoordinate(a.close),
      endY = p.main.priceToCoordinate(b.close);
    if (x === null || endX === null || y === null || endY === null) return;
    const { width, height } = p.chart.paneSize();
    if (
      !box ||
      box.x !== x ||
      box.endX !== endX ||
      box.y !== y ||
      box.endY !== endY ||
      box.width !== width ||
      box.height !== height
    )
      position({ x, y, endX, endY, width, height });
  });
  const update = (e: React.PointerEvent, confirm: boolean) => {
    if (!plot.current || e.button > 0 || (!confirm && (fixed || !from))) return;
    const r = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    const { chart } = plot.current;
    if (x >= chart.paneSize().width || y >= chart.paneSize().height) return;
    // The plot has empty space after the newest bar. Let edge taps snap to it.
    const index = chart.timeScale().coordinateToLogical(x);
    if (index === null || !bars.length) return;
    const timestamp =
      bars[Math.min(bars.length - 1, Math.max(0, Math.round(index)))].time;
    if (!measurement || fixed) mark({ from: timestamp });
    else if (timestamp !== from) mark({ from, to: timestamp, fixed: confirm });
  };
  return (
    <div
      className="measure-surface"
      onPointerMove={(e) => update(e, false)}
      onPointerUp={(e) => update(e, true)}
    >
      {(!measurement || !to) && (
        <div className="measure-start">
          <Ruler size={14} />
          {measurement ? "Pick the second close" : "Pick the first close"}
        </div>
      )}
      {box && measurement && (
        <div className={dir(measurement.delta)}>
          <svg
            aria-hidden
            className="measure-shape"
            width={box.width}
            height={box.height}
          >
            {to && (
              <>
                <rect
                  x={Math.min(box.x, box.endX)}
                  y={Math.min(box.y, box.endY)}
                  width={Math.abs(box.endX - box.x)}
                  height={Math.abs(box.endY - box.y)}
                  fill="currentColor"
                  opacity=".14"
                />
                <path
                  d={
                    "M" +
                    box.x +
                    " " +
                    box.y +
                    " H" +
                    box.endX +
                    " V" +
                    box.endY +
                    " H" +
                    box.x +
                    "Z"
                  }
                  fill="none"
                  stroke="currentColor"
                  strokeDasharray="3 3"
                />
                <path
                  d={
                    "M" + box.x + " " + box.y + " L" + box.endX + " " + box.endY
                  }
                  strokeWidth="1.6"
                  stroke="currentColor"
                />
              </>
            )}
            {[
              [box.x, box.y],
              [box.endX, box.endY],
            ].map(([x, y], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={4}
                strokeWidth={2}
                stroke="currentColor"
                fill="var(--deep)"
              />
            ))}
          </svg>
          {to && (
            <div
              className="measure-output num"
              style={{
                left:
                  "clamp(min(49%,101px)," +
                  (box.x + box.endX) / 2 +
                  "px,max(51%,100% - 101px))",
                top:
                  Math.min(box.y, box.endY) > 97
                    ? Math.min(box.y, box.endY) - 74
                    : Math.min(box.height - 65, Math.max(box.y, box.endY) + 10),
              }}
            >
              <strong>
                {(measurement.delta >= 0 ? "+" : "−") +
                  "$" +
                  Math.abs(measurement.delta).toFixed(
                    byId[symbol].precision,
                  )}{" "}
                · {pct(measurement.returnPct)}
              </strong>
              <span>
                {measurement.seconds / 60}m ·{" "}
                {compactUnits(symbol, measurement.volume)} vol
              </span>
              {fixed && (
                <button
                  title="Close measurement"
                  onPointerUp={(e) => e.stopPropagation()}
                  onClick={exit}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
