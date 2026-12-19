import { quote, compactUnits } from "./market";
import { memo, useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { BadgeCheck, TriangleAlert, Radio, Clock3, X } from "lucide-react";
import { depth, price, type Level } from "./market";
import { useDesk, inspectFill, set, holdReceipt } from "./store";

// Only the digits which changed remount. Prices stay aligned even on rapid ticks.
export const Readout = memo(function Readout({
  value,
  label = price(value),
}: {
  value: number;
  label?: string;
}) {
  const last = useRef(value);
  const replay = useDesk((s) => s.replay);
  const prev = last.current;
  useLayoutEffect(() => {
    last.current = value;
  }, [value]);
  // The rolling digits are decorative. Expose the value as one readable label.
  return (
    <span className="dial" role="img" aria-label={label}>
      {[...label].map((digit, i) => (
        <span className="window" key={label.length - i} aria-hidden="true">
          <span
            key={digit}
            className={
              value === prev || replay ? "" : value > prev ? "rise" : "fall"
            }
          >
            {digit}
          </span>
        </span>
      ))}
    </span>
  );
});

export function Notice({ message }: { message: string }) {
  const reduced = useReducedMotion();
  const id = useDesk((s) => s.noticeFill);
  const ok = /Filled|order filled/i.test(message);
  const bad =
    /enough|insufficient|shock|enter a|valid|unknown|enter 1|below minimum|^(min|max) |steps of/i.test(
      message,
    );
  const Icon = ok
    ? BadgeCheck
    : bad
      ? TriangleAlert
      : message.includes("open")
        ? Clock3
        : Radio;
  return (
    <AnimatePresence mode="wait">
      {message && (
        <motion.div
          initial={{ opacity: 0, y: reduced ? 0 : 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduced ? 0 : 6 }}
          transition={{ duration: 0.18 }}
          key={message + id}
          role="status"
          className={"toast " + (ok ? "fill-toast" : bad ? "error-toast" : "")}
        >
          <Icon size={19} />
          <div>{message}</div>
          {!!id && (
            <button
              className="fill-link"
              onPointerEnter={() => holdReceipt(id, true)}
              onPointerLeave={(e) =>
                holdReceipt(id, e.currentTarget.matches(":focus"))
              }
              onFocus={() => holdReceipt(id, true)}
              onBlur={(e) => holdReceipt(id, e.currentTarget.matches(":hover"))}
              onClick={() => inspectFill(id)}
            >
              View fill
            </button>
          )}
          <button
            className="dismiss-notice"
            aria-label="Dismiss notification"
            onClick={() => set({ toast: "", noticeFill: 0 })}
          >
            <X size={16} />
          </button>
          <i />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// One drawing of the book: bids then asks, each a filled step curve.
function Shape({ curves, out = false }: { curves: string[]; out?: boolean }) {
  return (
    <svg
      className={"ribbon-shape " + (out ? "out" : "in")}
      viewBox="0 0 320 42"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {curves.map((d, i) => {
        const color = i ? "down" : "up";
        return (
          <g className={color} key={color}>
            <path d={d + "V42H160Z"} fill={"url(#curve" + color + ")"} />
            <path
              d={d}
              strokeWidth={1.4}
              stroke="currentColor"
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        );
      })}
    </svg>
  );
}
export function DepthRibbon({
  book,
  onLimit,
}: {
  book: ReturnType<typeof depth>;
  onLimit: (p: number, buy: boolean) => void;
}) {
  const symbol = useDesk((s) => s.symbol);
  const [level, hover] = useState(-1);
  // The drawing has room for sixteen levels a side. An exchange book has more.
  const bids = book.bids.slice(0, 16),
    asks = book.asks.slice(0, 16);
  const levels = [...bids.slice().reverse(), ...asks];
  const max = Math.max(...levels.map((l) => l.total));
  // Slots 0 to 15 are bids from the outside in, 16 to 31 asks from the inside out.
  const at = (slot: number) => (slot < 16 ? bids[15 - slot] : asks[slot - 16]);
  const current = level >= 0 ? at(level) : undefined;
  const curve = (list: Level[], bid: boolean) => {
    let d = "M160 40";
    list.forEach(({ total }, i) => {
      d +=
        "V" +
        (40 - (total / max) * 36).toFixed(2) +
        "H" +
        (160 + (bid ? -1 : 1) * 10 * (i + 1));
    });
    return d;
  };
  // A new book fades in over the last one. Opacity runs on the compositor,
  // where a morphing path would redraw the page on every frame.
  const curves = [curve(bids, true), curve(asks, false)];
  const [shapes, show] = useState<{ current: string[]; previous?: string[] }>({
    current: curves,
  });
  if (shapes.current.join() !== curves.join())
    show({ current: curves, previous: shapes.current });
  return (
    <button
      className="ribbon"
      aria-label="Cumulative depth. Select a price to set a limit"
      onPointerMove={(e) => {
        const bounds = e.currentTarget.getBoundingClientRect();
        hover(
          Math.max(
            0,
            Math.min(
              31,
              Math.floor(((e.clientX - bounds.left) * 32) / bounds.width),
            ),
          ),
        );
      }}
      onPointerLeave={() => hover(-1)}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const index = e.detail
          ? Math.max(
              0,
              Math.min(
                31,
                Math.floor(((e.clientX - rect.left) * 32) / rect.width),
              ),
            )
          : level >= 0
            ? level
            : 15;
        const picked = at(index);
        if (picked) onLimit(picked.p, index < 16);
      }}
    >
      <svg viewBox="0 0 320 42" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          {["up", "down"].map((color) => (
            <linearGradient
              key={color}
              id={"curve" + color}
              className={color}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop stopColor="currentColor" stopOpacity=".47" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".035" />
            </linearGradient>
          ))}
        </defs>
      </svg>
      {shapes.previous && (
        <Shape key={shapes.previous.join()} curves={shapes.previous} out />
      )}
      <Shape key={shapes.current.join()} curves={shapes.current} />
      <svg viewBox="0 0 320 42" preserveAspectRatio="none" aria-hidden="true">
        {current && (
          <line
            x1={level * 10 + 5}
            x2={level * 10 + 5}
            y1="0"
            y2="42"
            stroke="white"
            strokeDasharray="3 3"
          />
        )}
      </svg>
      {current && (
        <span className="num">
          ${quote(symbol, current.p)} · {compactUnits(symbol, current.total)}{" "}
          {symbol}
        </span>
      )}
    </button>
  );
}
