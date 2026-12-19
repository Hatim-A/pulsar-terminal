import { useMemo, useState, useRef, useLayoutEffect, useEffect } from "react";
import {
  AreaSeries,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import {
  Camera,
  CirclePlus,
  Ruler,
  ChartNoAxesCombined,
  CandlestickChart,
  Activity,
  ChartSpline,
  ChevronDown,
  Crosshair,
  Minus,
  TrendingUp,
  Trash2,
  Maximize,
  Minimize,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  MoveRight,
} from "lucide-react";
import {
  byId,
  dir,
  dayMove,
  dayOpen,
  dayBar,
  pct,
  quote,
  compactUnits,
  units,
  bars,
  start,
  type Bar,
} from "./market";
import { useDesk, tape, set, get } from "./store";
import { Readout } from "./Motion";
import { volumeProfile } from "./volumeProfile";
import { saveChart } from "./snapshot";
import { MeasureTool, Events } from "./Studies";
import { benchmarkFor } from "./studies";
import { Compare } from "./Compare";
import { PriceTool } from "./PriceTool";
import { Logo } from "./Common";

type Point = { time: UTCTimestamp; value: number };
type Plot = {
  chart: IChartApi;
  main: ISeriesApi<"Candlestick"> | ISeriesApi<"Line">;
  fill: ISeriesApi<"Area">;
  volume: ISeriesApi<"Histogram">;
  ema: ISeriesApi<"Line">;
  vwap: ISeriesApi<"Line">;
  sma: ISeriesApi<"Line">;
};
type Line = { id: string; a: Point; b?: Point; ray?: boolean };
let drawings: Line[] = [];
const preferences = {
  interval: 1,
  line: false,
  enabled: [true, false, true, true, true, true, true],
};
const intervals = [1, 3, 5, 15, 30, 60];
const palettes = new Map<string, string[]>();
const tools = [
  Crosshair,
  TrendingUp,
  Minus,
  MoveRight,
  Ruler,
  CirclePlus,
  Trash2,
];
const indicators = [
  "EMA 9",
  "VWAP",
  "SMA 20",
  "Volume",
  "Trades, orders & alerts",
  "News events",
  "Volume profile",
];
function series(data: Bar[]) {
  let ema = data[0].close,
    sv = 0,
    pv = 0,
    ma = 0;
  return data.map((b, i) => {
    ema = 0.2 * b.close + 0.8 * ema;
    if (b.time % 86400 === 0) sv = pv = 0;
    sv += b.volume;
    pv += ((b.high + b.low + b.close) / 3) * b.volume;
    ma += b.close - (data[i - 20]?.close ?? 0);
    return {
      ...b,
      time: b.time as UTCTimestamp,
      ema,
      vwap: sv ? pv / sv : b.close,
      sma: ma / Math.min(i + 1, 20),
    };
  });
}
export default function Chart() {
  const el = useRef<HTMLDivElement>(null),
    plot = useRef<Plot | null>(null);
  const comparison = useDesk((s) => s.comparison);
  const symbol = useDesk((s) => s.symbol),
    theme = useDesk((s) => s.theme + Number(s.alarm)),
    frame = useDesk((s) => s.frame);
  const [interval, period] = useState(preferences.interval),
    [line, toggle] = useState(preferences.line),
    [picked, pick] = useState<{ symbol: string; price: number; x: number }>(),
    [tool, activate] = useState(0),
    [menu, show] = useState(false);
  const [enabled, enable] = useState(preferences.enabled),
    [version, redraw] = useState(0);
  useEffect(() => {
    Object.assign(preferences, { interval, line, enabled });
  }, [interval, line, enabled]);
  const [hover, focus] = useState<number>();
  const data = useMemo(
    () => series(bars(tape, symbol, frame.t, interval)),
    [frame, symbol, interval],
  );
  const last = data[data.length - 1],
    bar = data.find((b) => b.time === hover) ?? last;
  const p = frame.quotes[symbol].p,
    s = byId[symbol],
    change = dayMove(tape, symbol, frame.t);
  // Reading custom properties forces a style recalculation of the whole page,
  // so read them once per theme rather than on every price update.
  const colors = () => {
    let cached = palettes.get(theme);
    if (!cached) {
      const css = getComputedStyle(el.current!);
      cached = [
        "--up",
        "--down",
        "--accent",
        "--gold",
        "--blue",
        "--muted",
        "--grid",
      ].map((key) => css.getPropertyValue(key).trim());
      palettes.set(theme, cached);
    }
    return cached;
  };
  const sketch = useRef<SVGSVGElement>(null);
  const beacon = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const reset = () => {
    const chart = plot.current?.chart;
    if (chart) {
      const n = Math.min(
        Math.ceil((el.current!.clientWidth - 70) / 6.85),
        tape.length / (12 * interval),
      );
      chart.timeScale().setVisibleLogicalRange({
        from: Math.max(0, Math.floor(get().frame.t / (12 * interval)) - n),
        to: Math.floor(get().frame.t / (12 * interval)) + 5,
      });
      chart.priceScale("right").applyOptions({ autoScale: true });
    }
  };
  useLayoutEffect(() => {
    const node = el.current!,
      [up, down, accent, gold, blue, muted, grid] = colors();
    const chart = createChart(node, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: muted,
        fontSize: 11,
        fontFamily: "Geist Mono, monospace",
      },
      grid: {
        vertLines: { color: grid + "a0" },
        horzLines: { color: grid + "dd" },
      },
      localization: {
        tickmarksPriceFormatter: (levels: number[]) => {
          const gap = Math.abs((levels[1] ?? levels[0]) - levels[0]) * 0.43;
          const { frame, account } = get();
          const current = frame.quotes[symbol].p / s.scale;
          const pos = account.positions[symbol];
          const avg =
            preferences.enabled[4] && pos
              ? pos.cost / pos.qty / s.scale
              : Infinity;
          return levels.map((n) =>
            Math.min(Math.abs(n - avg), Math.abs(n - current)) < gap
              ? ""
              : n.toFixed(s.precision),
          );
        },
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        borderColor: grid,
        barSpacing: 6,
        rightOffset: 5,
        minBarSpacing: 2,
      },
      rightPriceScale: {
        borderColor: grid,
        entireTextOnly: true,
        scaleMargins: { top: 0.19, bottom: 0.2 },
      },
      crosshair: {
        mode: 0,
        vertLine: { color: muted, labelBackgroundColor: "#36344e" },
        horzLine: { color: muted, labelBackgroundColor: "#36344e" },
      },
      handleScroll: { vertTouchDrag: false },
    });
    const priceFormat = {
      type: "price" as const,
      precision: s.precision,
      minMove: 1 / s.scale,
      base: s.scale,
    };
    const fill = chart.addSeries(AreaSeries, {
      priceFormat,
      lineVisible: false,
      topColor: accent + (line ? "70" : "30"),
      bottomColor: accent + "00",
      lastValueVisible: false,
      priceLineVisible: false,
      crosshairMarkerVisible: false,
      autoscaleInfoProvider: () => null,
    });
    const main = line
      ? chart.addSeries(LineSeries, {
          priceFormat,
          color: accent,
          lineWidth: 2,
        })
      : chart.addSeries(CandlestickSeries, {
          priceFormat,
          upColor: up,
          downColor: down,
          wickUpColor: up,
          wickDownColor: down,
          borderVisible: false,
          priceLineStyle: LineStyle.Dashed,
        });
    const volume = chart.addSeries(HistogramSeries, {
      priceScaleId: "volume",
      priceFormat: { type: "volume" },
      priceLineVisible: false,
      lastValueVisible: false,
    });
    volume
      .priceScale()
      .applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
    const average = (color: string) =>
      chart.addSeries(LineSeries, {
        priceFormat,
        color,
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
    plot.current = {
      chart,
      fill,
      main,
      volume,
      ema: average(gold),
      vwap: average(blue),
      sma: average(accent),
    };
    chart.subscribeCrosshairMove((e) => focus(e.time as number | undefined));
    return () => {
      chart.remove();
      plot.current = null;
    };
  }, [theme, symbol, line, interval]);
  const prev = useRef<{ t: number; plot: Plot } | null>(null);
  useLayoutEffect(() => {
    const obj = plot.current!,
      { main, fill, volume, ema, vwap, sma } = obj;
    const fresh = prev.current?.plot !== obj,
      t0 = prev.current?.t;
    // A live feed rewrites the forming frame every second. That frame and the
    // next one only touch the last bar, so they update it in place.
    const full = fresh || (t0 !== frame.t && t0 !== frame.t - 1);
    const [up, down] = colors();
    const items = full ? data : [last];
    const prices = items.map((b) => ({ ...b, value: b.close })),
      vols = items.map((b) => ({
        time: b.time,
        value: units(symbol, b.volume),
        color: (b.open <= b.close ? up : down) + "70",
      }));
    if (full) {
      fill.setData(prices);
      main.setData(prices);
      volume.setData(vols);
    } else {
      fill.update(prices[0]);
      main.update(prices[0]);
      volume.update(vols[0]);
    }
    [ema, vwap, sma].forEach((l, i) => {
      const points = items.map((b) => ({
        time: b.time,
        value: [b.ema, b.vwap, b.sma][i],
      }));
      if (full) l.setData(points);
      else l.update(points[0]);
    });
    if (fresh || (!get().replay && full)) reset();
    if (get().replay) obj.chart.timeScale().scrollToPosition(5, false);
    prev.current = { t: frame.t, plot: obj };
  }, [theme, symbol, line, interval, frame]);
  useLayoutEffect(() => {
    const { ema, vwap, sma, volume } = plot.current!;
    [ema, vwap, sma, volume].forEach((s, i) =>
      s.applyOptions({ visible: enabled[i] }),
    );
  }, [enabled, theme, symbol, interval, line]);
  const caption = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const { chart, main } = plot.current!;
    if (!enabled[6]) return;
    const primitive = volumeProfile(
      chart,
      main,
      symbol,
      interval,
      colors(),
      caption.current,
    );
    main.attachPrimitive(primitive);
    return () => {
      if (plot.current?.main === main) main.detachPrimitive(primitive);
    };
  }, [symbol, interval, theme, line, enabled[6]]);
  const account = useDesk((s) => s.account);
  useLayoutEffect(() => {
    if (!enabled[4]) return;
    const { main } = plot.current!;
    const [up, down, accent, gold] = colors();
    const fills = account.history
      .filter((o) => o.symbol === symbol && o.status === "Filled")
      .reverse();
    const markers = createSeriesMarkers(
      main,
      fills.map((o) => ({
        time: (start +
          Math.floor(o.tick / (12 * interval)) * interval * 60) as UTCTimestamp,
        position:
          o.side === "Buy" ? ("belowBar" as const) : ("aboveBar" as const),
        color: o.side === "Buy" ? up : down,
        shape: o.side === "Buy" ? ("arrowUp" as const) : ("arrowDown" as const),
        size: 0.9,
      })),
      { autoScale: false },
    );
    const draw = (value: number, title: string, color: string) =>
      main.createPriceLine({
        price: value / s.scale,
        title,
        color,
        lineStyle: LineStyle.Dashed,
        lineWidth: 1,
      });
    const pos = account.positions[symbol];
    const lines = pos ? [draw(pos.cost / pos.qty, "Avg", accent)] : [];
    for (const o of account.pending.filter((o) => o.symbol === symbol)) {
      if (o.stop) {
        lines.push(
          draw(o.stop, "SL · " + compactUnits(symbol, o.qty), down),
          draw(o.limit!, "TP · " + compactUnits(symbol, o.qty), up),
        );
      } else
        lines.push(
          draw(o.limit!, o.side + " · " + compactUnits(symbol, o.qty), gold),
        );
    }
    return () => {
      if (plot.current?.main === main) {
        markers.detach();
        lines.forEach((l) => main.removePriceLine(l));
      }
    };
  }, [theme, symbol, line, interval, enabled, account]);
  const alerts = useDesk((s) => s.alerts),
    replay = useDesk((s) => s.replay);
  const locked = replay;
  useLayoutEffect(() => {
    if (replay || !enabled[4]) return;
    const { main } = plot.current!;
    const gold = colors()[3];
    const lines = alerts
      .filter((a) => a.symbol === symbol)
      .map((a) =>
        main.createPriceLine({
          price: a.threshold / s.scale,
          color: gold,
          title: "Alert",
          lineStyle: LineStyle.Dotted,
          lineWidth: 1,
        }),
      );
    return () => {
      if (plot.current?.main === main)
        lines.forEach((l) => main.removePriceLine(l));
    };
  }, [theme, symbol, line, interval, alerts, replay, enabled]);
  useEffect(() => {
    if (tool === 5 && locked) activate(0);
    if (tool !== 5 || symbol !== picked?.symbol) pick(undefined);
  }, [tool, locked, symbol, picked?.symbol]);
  const extend = tool
    ? 0
    : drawings.some((d) => d.id === symbol && (d.ray || d.b))
      ? last.time
      : 0;
  useEffect(() => {
    const { chart, main } = plot.current!;
    const cleanup: (() => void)[] = [];
    const layer = sketch.current!;
    const context = layer.querySelector("line")!;
    context.setAttribute("opacity", "0");
    for (const { a, b, ray } of drawings.filter(
      (l) =>
        l.id === symbol && (!l.b || Math.max(l.a.time, l.b.time) <= last.time),
    )) {
      if (!b) {
        const mark = main.createPriceLine({
          price: a.value,
          color: colors()[4],
          lineWidth: 2,
          lineStyle: LineStyle.Dashed,
        });
        cleanup.push(() => main.removePriceLine(mark));
      } else {
        const l = chart.addSeries(LineSeries, {
          color: colors()[4],
          lineWidth: 2,
          lastValueVisible: false,
          priceLineVisible: false,
          crosshairMarkerVisible: false,
          autoscaleInfoProvider: () => null,
        });
        const points = [a, b].sort((x, y) => x.time - y.time);
        if (ray) {
          const [x, y] = points;
          const end = last.time;
          if (end > y.time)
            points.push({
              time: end,
              value:
                x.value +
                ((end - x.time) * (y.value - x.value)) / (y.time - x.time),
            });
        }
        l.setData(points);
        cleanup.push(() => chart.removeSeries(l));
      }
    }
    let first: Point | undefined;
    const mouse = (event: PointerEvent) => {
      const rect = layer.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const preview = (event: PointerEvent) => {
      if (!first && tool !== 2) return;
      const { x, y } = mouse(event);
      const x0 = first ? chart.timeScale().timeToCoordinate(first.time) : 0;
      const y0 = first ? main.priceToCoordinate(first.value) : y;
      if (x0 === null || y0 === null) return;
      const x1 = tool === 2 ? chart.timeScale().width() : x;
      for (const [name, value] of Object.entries({
        x1: x0,
        y1: y0,
        x2: x1,
        y2: y,
        opacity: 1,
      }))
        context.setAttribute(name, String(value));
    };
    const onClick = (event: PointerEvent) => {
      if (!tool || tool >= 4 || event.button !== 0) return;
      const { x, y } = mouse(event);
      if (x > chart.timeScale().width() || y > chart.paneSize().height) return;
      const time = chart.timeScale().coordinateToTime(x);
      const value = main.coordinateToPrice(y);
      if (time === null || value === null) return;
      const a = { time: time as UTCTimestamp, value: Number(value) };
      if (tool === 2) drawings.push({ id: symbol, a });
      else if (!first || first.time === a.time) {
        first = a;
        preview(event);
        status.current!.textContent = "Choose second point";
        return;
      } else drawings.push({ id: symbol, a: first, b: a, ray: tool === 3 });
      activate(0);
      redraw((x) => x + 1);
    };
    layer.addEventListener("pointerup", onClick);
    layer.addEventListener("pointermove", preview);
    return () => {
      layer.removeEventListener("pointerup", onClick);
      layer.removeEventListener("pointermove", preview);
      if (plot.current?.chart === chart) {
        cleanup.forEach((f) => f());
      }
    };
  }, [tool, theme, version, symbol, interval, line, extend]);
  const zoom = (factor: number) => {
    const t = plot.current!.chart.timeScale();
    t.applyOptions({
      barSpacing: Math.min(42, Math.max(2, t.options().barSpacing * factor)),
    });
  };
  // Reproject the price cursor with the chart, including pan and scale changes.
  useLayoutEffect(() => {
    const { chart, main } = plot.current!,
      el = beacon.current!;
    let raf = 0;
    const paint = () => {
      const x = chart.timeScale().timeToCoordinate(last.time),
        y = main.priceToCoordinate(last.close);
      const size = chart.paneSize();
      el.hidden =
        x === null ||
        y === null ||
        x < 0 ||
        x > size.width ||
        y < 0 ||
        y > size.height;
      if (!el.hidden) el.style.transform = "translate(" + x + "px," + y + "px)";
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(paint);
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(sync);
    chart.timeScale().subscribeSizeChange(sync);
    chart.subscribeCrosshairMove(sync);
    sync();
    return () => {
      cancelAnimationFrame(raf);
      if (plot.current?.chart === chart) {
        chart.timeScale().unsubscribeVisibleLogicalRangeChange(sync);
        chart.timeScale().unsubscribeSizeChange(sync);
        chart.unsubscribeCrosshairMove(sync);
      }
    };
  }, [frame, theme, symbol, interval, line, last]);
  const [expanded, expand] = useState(false);
  useEffect(() => {
    const exit = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !get().overlay) {
        expand(false);
        activate(0);
        show(false);
      }
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, []);
  useEffect(() => {
    if (comparison) {
      activate(0);
      show(false);
    }
  }, [comparison]);
  const secondsLeft = interval * 60 - ((frame.t * 5) % (interval * 60));
  const today = useMemo(() => dayBar(tape, symbol, frame.t), [frame, symbol]);
  return (
    <div className={"chart-inner " + (expanded ? "expanded" : "")}>
      <div className="instrument" data-long={s.precision > 6}>
        {expanded && <span className="micro expandedSim">Simulated</span>}
        <button
          className="flex items-center gap-3"
          onClick={() => set({ overlay: "symbols" })}
        >
          <Logo id={symbol} size={38} />
          <div className="text-left">
            <b>
              {symbol}
              <em className="quote-unit">/USDT</em> <ChevronDown size={15} />
            </b>
            <small>{s.name} · Spot</small>
          </div>
        </button>
        <div className="quote">
          <strong className="num">
            <Readout key={symbol} value={p} label={"$" + quote(symbol, p)} />
          </strong>
          <span className={"num " + dir(change)}>
            <i className="quote-change">
              {change >= 0 ? "+" : ""}
              {quote(symbol, p - dayOpen(tape, symbol, frame.t))}{" "}
            </i>
            {pct(change)}
          </span>
        </div>
        <div
          className="candle-clock num"
          title="Simulated time remaining in this candle"
        >
          <svg viewBox="0 0 20 20" aria-hidden>
            <circle cx="10" cy="10" r="8" />
            <circle
              cx="10"
              cy="10"
              r="8"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 - (100 * secondsLeft) / (interval * 60)}
            />
          </svg>
          {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
          {String(secondsLeft % 60).padStart(2, "0")}
        </div>
        <div className="stats ml-auto">
          <div
            className="session-range"
            title="Last trade relative to the UTC day’s low and high"
          >
            <div>
              Low <span className="num">{today.low.toFixed(s.precision)}</span>
            </div>
            <div className="day-range">
              <span
                style={{
                  transform:
                    "translateX(" +
                    Math.min(
                      100,
                      Math.max(
                        0,
                        ((p / s.scale - today.low) /
                          (today.high - today.low || 1)) *
                          100,
                      ),
                    ).toFixed(2) +
                    "%)",
                }}
              >
                <i />
              </span>
            </div>
            <div>
              High{" "}
              <span className="num">{today.high.toFixed(s.precision)}</span>
            </div>
          </div>
          <div>
            Volume
            <span className="num">{compactUnits(symbol, today.volume)}</span>
          </div>
        </div>
      </div>
      <div className="mobile-range">
        <span>
          Low <b className="num">{today.low.toFixed(s.precision)}</b>
        </span>
        <i>
          <i
            style={{
              left:
                Math.max(
                  0,
                  Math.min(
                    100,
                    ((p / s.scale - today.low) * 100) /
                      (today.high - today.low || 1),
                  ),
                ) + "%",
            }}
          />
        </i>
        <span>
          High <b className="num">{today.high.toFixed(s.precision)}</b>
        </span>
        <span>
          Vol <b className="num">{compactUnits(symbol, today.volume)}</b>
        </span>
      </div>
      <div className={"plot-slot " + (comparison ? "comparing" : "")}>
        {comparison && <Compare expanded={expanded} expand={expand} />}
        <div className="toolbar">
          {intervals.map((v) => (
            <button
              key={v}
              data-period={v}
              className={interval === v ? "chosen" : ""}
              aria-pressed={interval === v}
              onClick={() => period(v)}
            >
              {v === 60 ? "1h" : v + "m"}
            </button>
          ))}
          <label className="interval-picker">
            {interval === 60 ? "1h" : interval + "m"}
            <ChevronDown size={12} />
            <select
              aria-label="Candle interval"
              value={interval}
              onChange={(e) => period(Number(e.target.value))}
            >
              {intervals.map((n) => (
                <option key={n} value={n}>
                  {n === 60 ? "1 hour" : n === 1 ? "1 minute" : n + " minutes"}
                </option>
              ))}
            </select>
          </label>
          <i />
          <button title="Toggle chart type" onClick={() => toggle(!line)}>
            {line ? <ChartSpline /> : <CandlestickChart />}
          </button>
          <i />
          <button title="Indicators" onClick={() => show(!menu)}>
            <Activity />
            <span>Indicators</span>
          </button>
          <button
            title="Compare performance (C)"
            className="compare-trigger"
            onClick={() => {
              show(false);
              activate(0);
              set({ comparison: benchmarkFor(symbol) });
            }}
          >
            <ChartNoAxesCombined />
            <span>Compare</span>
          </button>
          {menu && (
            <>
              <button
                className="dismiss"
                aria-label="Close indicators"
                onClick={() => show(false)}
              />
              <div className="popup">
                {indicators.map((ind, i) => (
                  <label key={ind}>
                    <input
                      type="checkbox"
                      checked={enabled[i]}
                      onChange={() =>
                        enable(enabled.map((v, j) => (j === i ? !v : v)))
                      }
                    />
                    {ind}
                  </label>
                ))}
              </div>
            </>
          )}
          <button
            className="ml-auto"
            title="Save chart as PNG"
            onClick={() => {
              if (el.current && plot.current)
                saveChart(
                  plot.current.chart.takeScreenshot(),
                  el.current,
                  symbol,
                  p,
                  frame.t,
                  interval,
                  get().replay,
                );
            }}
          >
            <Camera />
          </button>
          <button title="Fit chart" onClick={reset}>
            <RotateCcw />
          </button>
          <button
            title={comparison ? undefined : "Expand chart"}
            onClick={() => expand(!expanded)}
          >
            {expanded ? <Minimize /> : <Maximize />}
          </button>
        </div>
        <div className="flex min-h-0 grow">
          <div className="tools">
            {tools.map((Icon, i) => (
              <button
                title={
                  [
                    "Crosshair",
                    "Trend line",
                    "Horizontal level",
                    "Trend ray",
                    "Measure closes",
                    "Pick a price",
                    "Clear drawings",
                  ][i]
                }
                key={i}
                disabled={i === 5 && locked}
                aria-pressed={i < 6 ? i === tool : undefined}
                className={i === tool ? "chosen" : ""}
                onClick={() => {
                  if (i === 6) {
                    drawings = drawings.filter((d) => d.id !== symbol);
                    redraw((v) => v + 1);
                    activate(0);
                  } else activate(i === tool ? 0 : i);
                }}
              >
                <Icon />
              </button>
            ))}
            <button
              className="mt-auto"
              title="Zoom in"
              onClick={() => zoom(1.3)}
            >
              <ZoomIn />
            </button>
            <button title="Zoom out" onClick={() => zoom(0.75)}>
              <ZoomOut />
            </button>
          </div>
          <div
            className="relative min-w-0 flex-1"
            onContextMenu={(e) => {
              if (
                locked ||
                comparison ||
                !plot.current ||
                tool === 4 ||
                (e.target as HTMLElement).closest(
                  ".price-start,.price-card,.news-note",
                )
              )
                return;
              const { chart, main } = plot.current;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left,
                y = e.clientY - rect.top;
              const value = main.coordinateToPrice(y);
              if (
                x >= chart.paneSize().width ||
                y >= chart.paneSize().height ||
                value === null ||
                value <= 0
              )
                return;
              e.preventDefault();
              activate(5);
              pick({ price: Math.round(value * s.scale), x, symbol });
            }}
          >
            <div ref={el} className="absolute inset-0" />
            <div
              ref={beacon}
              className={"beacon " + dir(last.close - last.open)}
            >
              <i key={frame.t} />
            </div>
            <svg
              ref={sketch}
              className={"sketch " + (tool && tool < 4 ? "drawing" : "")}
            >
              <line
                stroke="var(--blue)"
                strokeWidth={1.5}
                strokeDasharray="5 3"
              />
            </svg>
            {tool === 5 && !comparison && !locked && (
              <PriceTool
                key={symbol + theme + interval + line}
                plot={plot}
                picked={symbol === picked?.symbol ? picked : undefined}
                pick={pick}
                exit={(draft) => {
                  activate(0);
                  if (draft) expand(false);
                }}
              />
            )}
            {tool === 4 && !comparison && (
              <MeasureTool
                key={symbol + theme + interval + line}
                plot={plot}
                bars={data}
                exit={() => activate(0)}
              />
            )}
            {tool === 0 && enabled[5] && !comparison && (
              <Events
                key={symbol + theme + interval + line}
                plot={plot}
                interval={interval}
              />
            )}
            <span
              className="profile-caption num"
              ref={caption}
              hidden={!enabled[6]}
            />
            <div className="legend num">
              <div>
                {["O", "H", "L", "C"].map((v, i) => (
                  <span key={v}>
                    {v}{" "}
                    <b className={dir(bar.close - bar.open)}>
                      {[bar.open, bar.high, bar.low, bar.close][i].toFixed(
                        s.precision,
                      )}
                    </b>
                  </span>
                ))}
              </div>
              <div>
                {indicators.slice(0, 3).map(
                  (name, i) =>
                    enabled[i] && (
                      <span
                        key={name}
                        style={{
                          color: [
                            "var(--gold)",
                            "var(--blue)",
                            "var(--accent)",
                          ][i],
                        }}
                      >
                        {name}{" "}
                        {[bar.ema, bar.vwap, bar.sma][i].toFixed(s.precision)}
                      </span>
                    ),
                )}
              </div>
              {!!tool && tool < 4 && (
                <span className="hint" ref={status}>
                  {tool === 2 ? "Choose price" : "Choose first point"}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
