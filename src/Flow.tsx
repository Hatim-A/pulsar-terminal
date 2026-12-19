import { useState, useLayoutEffect, useRef, useMemo, useEffect } from "react";
import {
  Waves,
  ChevronDown,
  ArrowDownRight,
  ArrowUpRight,
  ListFilter,
  CircleHelp,
  Pause,
  Play,
  X,
  RotateCcw,
  Crosshair,
  ChevronRight,
  ChartNoAxesColumn,
  CircleDot,
  Layers,
} from "lucide-react";
import { useDesk, set, tape, seek, select, live } from "./store";
import {
  time,
  quote,
  quoteInput,
  compactUnits,
  pct,
  dir,
  assets,
  byId,
  dayMove,
  bookAt,
} from "./market";
import { Logo } from "./Common";
import { prefillLimit } from "./priceActions";

import { type Model, type Modes, paint, mapData } from "./flowMap";
import "./flow.css";

function Surface({
  model,
  mode,
  cursor,
  hover,
  choose,
}: {
  model: Model;
  mode: Modes;
  cursor: number | null;
  hover: (t: number | null) => void;
  choose: (tick: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [shape, size] = useState<ReturnType<typeof paint>>();
  const theme = useDesk((s) => s.theme + Number(s.alarm));
  const live = useDesk((s) => !s.replay);
  const symbol = model.symbol;
  const { points, low, high } = model;
  const target =
    cursor == null
      ? points.length - 1
      : Math.max(0, Math.min(points.length - 1, cursor - points[0].tick));
  const point = points[target];
  useLayoutEffect(() => {
    const node = ref.current!;
    let width = -1,
      height = -1;
    const draw = () => {
      if (node.clientWidth === width && node.clientHeight === height) return;
      width = node.clientWidth;
      height = node.clientHeight;
      const next = paint(node, model, mode);
      size((prev) =>
        next?.field === prev?.field &&
        next?.stride === prev?.stride &&
        next?.offset === prev?.offset &&
        next?.height === prev?.height
          ? prev
          : next,
      );
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(node);
    return () => observer.disconnect();
  }, [model, mode, theme]);
  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!shape) return;
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    if (x < shape.offset || x > shape.field) return;
    return points[
      Math.min(Math.floor((x - shape.offset) / shape.stride), points.length - 1)
    ]?.tick;
  };
  const left = shape ? shape.offset + (target + 0.5) * shape.stride : 0,
    top = shape ? (shape.chartHeight * (high - point.p)) / (high - low) : 0;
  return (
    <div className="flow-field">
      <canvas
        ref={ref}
        aria-label="Inspect order flow by time"
        role="slider"
        tabIndex={0}
        aria-valuemin={points[0].tick}
        aria-valuemax={points.at(-1)!.tick}
        aria-valuenow={point.tick}
        aria-valuetext={
          time(point.tick, true) + " at $" + quote(symbol, point.p)
        }
        onPointerMove={(e) => {
          if (e.pointerType === "mouse") hover(pick(e) ?? null);
        }}
        onPointerLeave={() => hover(null)}
        onPointerUp={(e) => {
          const t = pick(e);
          if (e.button === 0 && t != null) choose(t);
        }}
        onKeyDown={(e) => {
          const index =
            e.key === "ArrowLeft"
              ? target - 1
              : e.key === "ArrowRight"
                ? target + 1
                : e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? points.length - 1
                    : null;
          if (index === null) return;
          e.preventDefault();
          choose(points[Math.max(0, Math.min(points.length - 1, index))].tick);
        }}
      />
      {shape && live && cursor === null && (
        <i className="flow-fresh" key={point.tick} style={{ left, top }} />
      )}
      {shape && cursor !== null && (
        <>
          <i className="flow-column" style={{ left }} />
          <i className="flow-cross" style={{ left, top }} />
          <div
            className="flow-marker num"
            style={{
              left: Math.max(69, Math.min(shape.width - 69, left)),
              top: top < 72 ? top + 19 : top - 66,
            }}
          >
            <strong>
              {time(point.tick, true)} ·{" "}
              <span className={dir(point.direction)}>
                ${quote(symbol, point.p)}
              </span>
            </strong>
            <span>
              {compactUnits(symbol, point.volume)} {symbol}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
const layers = [
  ["depth", "Liquidity", Layers],
  ["trades", "Bubbles", CircleDot],
  ["volume", "Profile", ChartNoAxesColumn],
] as const;
// Two bars that share the track. They scale rather than resize, so the
// compositor animates them.
function Split({ share }: { share: number }) {
  const scale = (n: number) => ({
    transform: "scaleX(" + (Number.isFinite(n) ? n : 0.5).toFixed(4) + ")",
  });
  return (
    <>
      <i style={scale(share)} />
      <i style={scale(1 - share)} />
    </>
  );
}
export default function Flow() {
  const symbol = useDesk((s) => s.symbol),
    frame = useDesk((s) => s.frame),
    replay = useDesk((s) => s.replay);
  const [minutes, span] = useState(10),
    [mode, show] = useState<Modes>({ depth: true, trades: true, volume: true });
  const [help, explain] = useState(false);
  const [held, hold] = useState<{ end: number; tick: number }>();
  const [over, hover] = useState<number | null>(null);
  const pinned =
    held && held.end <= frame.t && (!replay || held.end === frame.t)
      ? held
      : undefined;
  const end = pinned?.end ?? frame.t;
  const model = useMemo(
    () => mapData(tape, symbol, end, minutes),
    [symbol, end, minutes],
  );
  const { points, distribution: d } = model;
  const cursor = pinned?.tick ?? over;
  const i =
    cursor === null
      ? points.length - 1
      : Math.max(0, Math.min(points.length - 1, cursor - points[0].tick));
  const row = points[i],
    latest = points.at(-1)!;
  // History uses the book model. At the live edge a live session shows the
  // exchange's own book once it has arrived.
  const exchange = live && cursor === null && frame.book?.id === symbol;
  const { bids, asks } = exchange ? bookAt(symbol, frame) : row.book;
  const bid = bids.at(-1)!.total,
    ask = asks.at(-1)!.total;
  const bidPct = Math.round((100 * bid) / (bid + ask));
  const reset = () => {
    hover(null);
    hold(undefined);
  };
  useEffect(reset, [symbol, replay, minutes]);
  useEffect(() => {
    if (replay && held && held.end !== frame.t) reset();
  }, [replay, held, frame.t]);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (help) explain(false);
        else reset();
      }
    };
    addEventListener("keydown", escape);
    return () => removeEventListener("keydown", escape);
  }, [help]);
  const choose = (tick: number) => {
    hover(null);
    hold({ end, tick });
  };
  const enter = (p?: number, buy = true) => {
    select(symbol);
    set({ comparison: "" });
    if (p) prefillLimit(p, buy);
  };

  const at = dayMove(tape, symbol, latest.tick);
  const trade = (buy: boolean) => {
    const p = (buy ? bids : asks)[0].p,
      Icon = buy ? ArrowUpRight : ArrowDownRight;
    return (
      <button
        className={buy ? "up" : "down"}
        disabled={replay}
        title={
          "Prepare " + (buy ? "buy" : "sell") + " limit at $" + quote(symbol, p)
        }
        onClick={() => enter(p, buy)}
      >
        <span>
          <Icon size={14} />
          {buy ? "Bid" : "Ask"}
        </span>
        <b className="num">{quote(symbol, p)}</b>
      </button>
    );
  };
  return (
    <main className="flow-view">
      <section className="flow-main">
        <div className="flow-header">
          <label className="flow-symbol">
            <Logo id={symbol} size={36} />
            <b>{symbol}</b>
            <ChevronDown size={16} />
            <select
              aria-label="Flow symbol"
              value={symbol}
              onChange={(e) => {
                const id = e.target.value;
                reset();
                set({
                  symbol: id,
                  qty: byId[id].defaultQty,
                  budget: null,
                  limit: quoteInput(id, frame.quotes[id].p),
                });
              }}
            >
              {assets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} · {s.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flow-quote num">
            <strong>${quote(symbol, latest.p)}</strong>
            <span className={dir(at)}>{pct(at)}</span>
          </div>
          <div className="flow-windows compact-tabs">
            {[2, 5, 10, 15].map((n) => (
              <button
                aria-pressed={minutes === n}
                key={n}
                className={minutes === n ? "chosen" : ""}
                onClick={() => {
                  reset();
                  span(n);
                }}
              >
                {n}m
              </button>
            ))}
          </div>
          <button
            className={"flow-follow " + (pinned ? "chosen" : "")}
            aria-pressed={!!pinned}
            title={pinned ? "Release snapshot" : "Pin latest snapshot"}
            onClick={() => (pinned ? reset() : choose(latest.tick))}
          >
            {pinned ? <Play size={14} /> : <Pause size={14} />}
            {pinned ? "Resume" : "Freeze"}
          </button>
          <button className="flow-enter" onClick={() => enter()}>
            {replay ? "Chart" : "Trade"}
            <ChevronRight size={15} />
          </button>
        </div>
        <div className="flow-options">
          <h2>
            <Waves size={18} />
            Order flow
          </h2>
          <button
            className="flow-help"
            title="How to read order flow"
            aria-expanded={help}
            onClick={() => explain(!help)}
          >
            <CircleHelp size={15} />
          </button>
          <div className="flow-layers">
            {layers.map(([key, name, Icon]) => (
              <button
                title={name}
                key={key}
                aria-pressed={mode[key]}
                onClick={() => show({ ...mode, [key]: !mode[key] })}
              >
                <Icon size={14} />
                {name}
              </button>
            ))}
          </div>
          {mode.depth && (
            <div className="thermal">
              <span>Low</span>
              <i />
              <span>High</span>
            </div>
          )}
        </div>
        {help && (
          <div className="flow-key">
            <h3>
              Reading the map{" "}
              <button title="Close guide" onClick={() => explain(false)}>
                <X size={16} />
              </button>
            </h3>
            <p>
              <b>Liquidity</b> Brighter cells mark larger resting orders on
              either side of the book. Earlier quotes fade by 23% every five
              seconds.
              {live &&
                " Binance's public stream keeps no book history, so these cells come from a model around each price."}
            </p>
            <p>
              <b>Price &amp; volume</b> The line traces the last price. Each
              bubble and bar represents five seconds of{" "}
              {live ? "trading on Binance" : "simulated trading"}.
              Larger means higher volume. When space is tight, only the largest
              bubbles in each group appear. Green marks an uptick, red a
              downtick. Flat prices keep the last direction.
            </p>
            <p>
              <b>Profile</b> The right edge totals token volume at each price.
              The point of control (POC) is the busiest price band. Delta
              subtracts downtick volume from uptick volume.
            </p>
            <p>
              Select a point to freeze the window. Use ← and → to inspect nearby
              quotes. Press Escape to resume.
            </p>
          </div>
        )}
        <Surface
          model={model}
          mode={mode}
          cursor={cursor}
          hover={hover}
          choose={choose}
        />
        <div className="flow-stats">
          <div>
            <small>Volume</small>
            <b className="num">{compactUnits(symbol, d.total)}</b>
          </div>
          <div>
            <small>Volume delta</small>
            <b className={"num " + dir(d.delta)}>
              {d.delta > 0 ? "+" : ""}
              {compactUnits(symbol, d.delta)}
            </b>
          </div>
          <div
            title={
              "Most traded band · $" +
              quote(symbol, d.poc.low) +
              " to $" +
              quote(symbol, d.poc.high)
            }
          >
            <small>
              <span>Point of control</span>
              <span>POC</span>
            </small>
            <b className="num">${quote(symbol, d.poc.low)}</b>
          </div>
          <div className="flow-split">
            <div className="num">
              <span className="up">Uptick {compactUnits(symbol, d.up)}</span>
              <span className="down">
                Downtick {compactUnits(symbol, d.down)}
              </span>
            </div>
            <div className="flow-ratio">
              <Split share={d.up / d.total} />
            </div>
          </div>
        </div>
      </section>
      <section className="flow-book">
        <div className="heading">
          <Crosshair />
          {pinned
            ? "Pinned book"
            : over !== null
              ? "Book snapshot"
              : live && !exchange
                ? "Book model"
                : "Order book"}
          <time className="ml-auto">{time(row.tick, true)} UTC</time>
        </div>
        <div className="snap-content">
          <div className="flow-buttons">
            {trade(true)}
            {trade(false)}
          </div>
          <div className="snap-label">
            <span className="up">
              Bids <b className="num">{bidPct}%</b>
            </span>
            <small>{Math.min(bids.length, asks.length)} levels</small>
            <span className="down">
              <b className="num">{100 - bidPct}%</b> Asks
            </span>
          </div>
          <div className="flow-ratio">
            <Split share={bidPct / 100} />
          </div>
          <button
            className="flow-replay"
            onClick={() => {
              set({ playing: false });
              seek(row.tick);
              reset();
            }}
          >
            <RotateCcw size={14} />
            Replay here<span className="num">{time(row.tick, true)}</span>
          </button>
        </div>
      </section>
      <section className="flow-tape" data-long={byId[symbol].precision > 6}>
        <div className="heading">
          <ListFilter />
          Time &amp; sales <span className="micro ml-auto">5s intervals</span>
        </div>
        <div className="flow-tape-row flow-columns">
          <span>Time (UTC)</span>
          <span>Price ($)</span>
          <span>Volume</span>
        </div>
        <div className="flow-scroll">
          {points
            .slice()
            .reverse()
            .map((q) => (
              <button
                key={q.tick}
                aria-pressed={row.tick === q.tick && !!pinned}
                onClick={() => choose(q.tick)}
                onMouseEnter={() => {
                  if (!pinned) hover(q.tick);
                }}
                onMouseLeave={() => hover(null)}
                className={
                  "flow-tape-row num " +
                  (row.tick === q.tick ? "pointed " : "") +
                  dir(q.direction)
                }
              >
                <i
                  style={{
                    width: Math.round((q.volume / model.maxVolume) * 100) + "%",
                  }}
                />
                <time>{time(q.tick, true)}</time>
                <b>
                  {q.direction > 0 ? "↗ " : q.direction < 0 ? "↘ " : ""}
                  {quote(symbol, q.p)}
                </b>
                <span>{compactUnits(symbol, q.volume)}</span>
              </button>
            ))}
        </div>
      </section>
    </main>
  );
}
