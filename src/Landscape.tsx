import {
  useMemo,
  useState,
  useLayoutEffect,
  useRef,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import {
  Expand,
  Box,
  X,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Scan,
  Rotate3D,
} from "lucide-react";
import { depth, quote, compactUnits, time } from "./market";
import { useDesk, tape } from "./store";
import { Logo } from "./Common";
import {
  drawMesh,
  type Hit,
  type Side,
  type Cursor,
  type Sample,
} from "./depthMesh";
import "./landscape.css";

const tone = (side: Side) => (side === "bids" ? "up" : "down");
const label = (side: Side) => (side === "bids" ? "Bid" : "Ask");

function Ladder({
  row,
  cursor,
  pin,
}: {
  row: Sample;
  cursor?: Cursor;
  pin: (c: Cursor) => void;
}) {
  const symbol = useDesk((s) => s.symbol);
  const high = Math.max(...[...row.bids, ...row.asks].map((l) => l.size));
  const cell = (side: Side, index: number) => {
    const level = row[side][index];
    return (
      <button
        className={
          tone(side) +
          (cursor?.side === side && cursor.index === index ? " active" : "")
        }
        onClick={() => pin({ side, index, tick: row.tick })}
        aria-label={
          label(side) +
          " " +
          (index + 1) +
          " at $" +
          quote(symbol, level.p) +
          ", " +
          compactUnits(symbol, level.size) +
          " " +
          symbol
        }
      >
        <i style={{ width: (level.size / high) * 100 + "%" }} />
        <span>{quote(symbol, level.p)}</span>
        <span>{compactUnits(symbol, level.size)}</span>
      </button>
    );
  };
  return (
    <aside className="depth-ladder">
      <div>
        <b>Book snapshot</b>
        <time>{time(row.tick, true)} UTC</time>
      </div>
      <div className="depth-columns">
        <span>Size</span>
        <b className="up">Bid</b>
        <b className="down">Ask</b>
        <span>Size</span>
      </div>
      <div className="depth-levels">
        {row.bids.map((_, index) => (
          <div className="num" key={index}>
            {cell("bids", index)}
            {cell("asks", index)}
          </div>
        ))}
      </div>
    </aside>
  );
}

export function Landscape() {
  const symbol = useDesk((s) => s.symbol);
  return <Surface key={symbol} symbol={symbol} />;
}

function Surface({ symbol }: { symbol: string }) {
  const frame = useDesk((s) => s.frame),
    replay = useDesk((s) => s.replay),
    theme = useDesk((s) => s.theme + Number(s.alarm));
  const [wide, expand] = useState(false),
    [yaw, turn] = useState(16),
    [span, windowSize] = useState(120);
  const [pinned, setPin] = useState<Cursor>(),
    [hover, focus] = useState<Cursor>();
  const [hits, measure] = useState<Hit[]>([]);
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  // A pinned book remains inspectable while the simulated exchange advances.
  const [heldAt, hold] = useState<number>();
  const end = replay ? frame.t : (heldAt ?? frame.t);
  function pin(next?: Cursor) {
    setPin(next);
    hold(next ? end : undefined);
  }
  useLayoutEffect(() => {
    clear();
  }, [replay]);
  const rows = useMemo(
    () =>
      Array.from({ length: Math.min(end + 1, span / 5 + 1) }, (_, i) => {
        const tick = end - i;
        return { ...depth(symbol, tick, tape[tick].quotes[symbol].p), tick };
      }),
    [end, symbol, span],
  );
  const chosen = pinned ?? hover;
  const row = rows.find((r) => r.tick === chosen?.tick) ?? rows[0];
  const marker = selectedPoint();
  const level = marker && row[marker.side][marker.index];
  const bid = row.bids[15].total,
    ask = row.asks[15].total;
  const bidPct = Math.round((100 * bid) / (bid + ask));
  const old = row.tick !== end;
  function selectedPoint() {
    if (!chosen || chosen.tick !== row.tick) return;
    return hits.find(
      (h) =>
        h.tick === chosen.tick &&
        h.side === chosen.side &&
        h.index === chosen.index,
    );
  }
  function clear() {
    pin(undefined);
    focus(undefined);
  }
  function toggle() {
    clear();
    expand((w) => !w);
  }
  useLayoutEffect(() => {
    if (pinned && pinned.tick !== row.tick) clear();
    if (hover && hover.tick !== row.tick) focus(undefined);
  }, [pinned, hover, row.tick]);
  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    return () => node.close();
  }, [wide]);
  useLayoutEffect(() => {
    const node = canvas.current!;
    let lastWidth = 0,
      lastHeight = 0;
    const update = () => {
      if (node.clientWidth !== lastWidth || node.clientHeight !== lastHeight) {
        lastWidth = node.clientWidth;
        lastHeight = node.clientHeight;
        measure(drawMesh(node, rows, yaw, symbol));
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [wide, rows, yaw, theme]);
  function probe(e: PointerEvent<HTMLCanvasElement>, select = false) {
    if (!select && (pinned || e.pointerType === "touch")) return;
    const bounds = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - bounds.left,
      y = e.clientY - bounds.top;
    let dist = Infinity,
      best: Hit | undefined;
    for (const hit of hits) {
      const d = (hit.x - x) ** 2 + (hit.y - y) ** 2;
      if (d <= dist) {
        best = hit;
        dist = d;
      }
    }
    if (select) {
      focus(undefined);
      pin(
        best &&
          pinned &&
          best.index === pinned.index &&
          best.tick === pinned.tick &&
          best.side === pinned.side
          ? undefined
          : best,
      );
    } else if (best !== hover) focus(best);
  }
  function step(horizontal: number, back: number) {
    const position = marker
      ? marker.side === "bids"
        ? 15 - marker.index
        : 16 + marker.index
      : 15;
    const target = Math.max(0, Math.min(31, position + horizontal));
    const tick = Math.min(
      end,
      Math.max(rows[rows.length - 1].tick, row.tick - back),
    );
    focus(undefined);
    pin({
      tick,
      index: target < 16 ? 15 - target : target - 16,
      side: target < 16 ? "bids" : "asks",
    });
  }
  function keys(e: KeyboardEvent) {
    if (e.key === "Escape" && !wide) {
      clear();
      return;
    }
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    step(
      e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0,
      e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0,
    );
  }
  const elapsed = (rows.length - 1) * 5;
  const mesh = (
    <div className={"landscape depth-mesh" + (wide ? " immersive" : "")}>
      <div className="depth-totals">
        <span className="up">
          Bids <b className="num">{compactUnits(symbol, bid)}</b>
        </span>
        <span className="down">
          <b className="num">{compactUnits(symbol, ask)}</b> Asks
        </span>
        <div>
          <i style={{ width: bidPct + "%" }} />
        </div>
      </div>
      <div className="depth-map">
        <canvas
          ref={canvas}
          tabIndex={0}
          role="group"
          aria-label="3D depth. Left and right arrows browse price levels. Up and down browse five-second snapshots."
          onKeyDown={keys}
          onPointerMove={(e) => probe(e)}
          onPointerLeave={() => focus(undefined)}
          onPointerDown={(e) => {
            if (e.button === 0) probe(e, true);
          }}
        />
        {marker && (
          <i
            className={"depth-pin " + tone(marker.side)}
            style={{ left: marker.x, top: marker.y }}
          >
            <i style={{ height: marker.floorY - marker.y }} />
          </i>
        )}
      </div>
      <div className="depth-inspect" aria-live={pinned ? "polite" : "off"}>
        {marker && level ? (
          <>
            <b className={"num " + tone(marker.side)}>
              {label(marker.side)} ${quote(symbol, level.p)}
            </b>
            <span className="num">
              {compactUnits(symbol, level.size)} {symbol}
            </span>
            <time>{time(marker.tick, true)}</time>
            {pinned && (
              <button title="Clear selection" onClick={clear}>
                <X size={14} />
              </button>
            )}
          </>
        ) : (
          <>
            <Scan size={14} />
            <span className="depth-hint">Inspect a level</span>
            <span className="depth-age">
              {elapsed === 120 ? "2 min" : elapsed + "s"} · 16 levels
            </span>
          </>
        )}
      </div>
      <div className="depth-yaw">
        <label>
          <Rotate3D size={15} />
          <span>Rotate</span>
          <input
            type="range"
            min="-42"
            max="42"
            value={yaw}
            onChange={(e) => turn(+e.target.value)}
            aria-label="Rotate landscape"
          />
        </label>
        <button title="Reset rotation" onClick={() => turn(0)}>
          <RotateCcw size={14} />
        </button>
        {!wide && (
          <button
            className="depth-expand"
            title="Expand depth"
            onClick={toggle}
          >
            <Expand size={15} />
          </button>
        )}
        {wide && (
          <div className="depth-time">
            <button
              title="Earlier snapshot"
              disabled={row.tick === rows[rows.length - 1].tick}
              onClick={() => step(0, 1)}
            >
              <ChevronLeft size={15} />
            </button>
            <time>{time(row.tick, true)} UTC</time>
            <button
              title="Later snapshot"
              disabled={!old}
              onClick={() => step(0, -1)}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
  if (!wide) return mesh;
  return (
    <dialog
      className="depth-lab"
      aria-label="Depth landscape"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        toggle();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter" && e.shiftKey) e.preventDefault();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) toggle();
      }}
    >
      <div className="depth-lab-body">
        <div className="depth-title">
          <Box size={19} />
          <h2>Depth landscape</h2>
          <span className="micro">
            {replay ? "Simulated replay" : "Simulated"}
          </span>
          <button title="Close depth" onClick={toggle}>
            <X size={18} />
          </button>
        </div>
        <div className="depth-bar">
          <Logo id={symbol} size={30} />
          <b>{symbol}</b>
          <strong className="num">
            ${quote(symbol, tape[row.tick].quotes[symbol].p)}
          </strong>
          <span>
            {pinned
              ? "Pinned · " + time(row.tick, true) + " UTC"
              : "Size in " + symbol + " · 5s snapshots"}
          </span>
          <div>
            {[30, 60, 120].map((n) => (
              <button
                key={n}
                aria-pressed={span === n}
                onClick={() => windowSize(n)}
              >
                {n === 30 ? "30s" : n / 60 + "m"}
              </button>
            ))}
          </div>
        </div>
        <div className="depth-main">
          {mesh}
          <Ladder row={row} cursor={marker} pin={pin} />
        </div>
      </div>
    </dialog>
  );
}
