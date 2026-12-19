import { useId, useState } from "react";
import { price, time, dayOffset } from "./market";
import type { Sample } from "./analytics";
// Label round clock times (00:00, 01:00…) rather than arbitrary quarter points.
// Ticks are five-second observations, so twelve make a minute.
const steps = [1, 2, 5, 10, 15, 30, 60, 120, 180, 360];
function clockTicks(first: number, last: number) {
  const minutes = ((last - first) * 5) / 60;
  const step = 12 * (steps.find((m) => minutes / m <= 5) ?? steps.at(-1)!);
  const ticks: number[] = [];
  // Round in day ticks, since tick zero may fall at any whole hour.
  const shift = dayOffset % step;
  for (
    let t = Math.ceil((first + shift) / step) * step - shift;
    t <= last;
    t += step
  )
    ticks.push(t);
  return ticks.length ? ticks : first === last ? [first] : [first, last];
}
export function Trace({
  points,
  format = price,
  shade = "var(--accent)",
  title,
  axis = false,
}: {
  points: Sample[];
  format?: (v: number) => string;
  shade?: string;
  title: string;
  axis?: boolean;
}) {
  const id = useId().replaceAll(":", "");
  const [cursor, seek] = useState<number | null>(null);
  const values = points.map((p) => p.value),
    min = Math.min(...values),
    max = Math.max(...values);
  const samples = points.map((s, i) => ({
    ...s,
    x: 5 + (i * 990) / Math.max(points.length - 1, 1),
    y: min === max ? 110 : 199 - ((s.value - min) / (max - min)) * 176,
  }));
  const d = samples.map((p, i) => (i ? "L" : "M") + p.x + " " + p.y).join(" ");
  const point =
    cursor === null
      ? samples[samples.length - 1]
      : samples[Math.round(cursor * (samples.length - 1))];
  return (
    <div
      className={"trace " + (axis ? "with-axis" : "")}
      role="img"
      aria-label={title + " " + format(point.value) + " at " + time(point.tick)}
      style={{ color: shade }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        seek(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
      }}
      onPointerLeave={() => seek(null)}
      onPointerDown={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        seek(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
      }}
    >
      <svg viewBox="0 0 1000 220" preserveAspectRatio="none">
        <defs>
          <linearGradient x1="0" y1="0" x2="0" y2="1" id={"area" + id}>
            <stop stopColor="currentColor" stopOpacity=".39" />
            <stop stopColor="currentColor" offset="1" stopOpacity=".008" />
          </linearGradient>
        </defs>
        {[23, 67, 111, 155, 199].map((y) => (
          <path
            key={y}
            d={"M0 " + y + "H1000"}
            stroke="var(--border)"
            vectorEffect="non-scaling-stroke"
            strokeDasharray="4 5"
            fill="none"
          />
        ))}
        <path
          d={d + "L" + samples.at(-1)!.x + " 220 L5 220Z"}
          fill={"url(#area" + id + ")"}
        />
        <path
          className="trace-line"
          d={d}
          fill="none"
          pathLength={1}
          strokeWidth="2"
          stroke="currentColor"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <i
        className="trace-dot"
        style={{ left: point.x / 10 + "%", top: point.y / 2.2 + "%" }}
      />
      {cursor !== null && (
        <>
          <i className="trace-rule" style={{ left: point.x / 10 + "%" }} />
          <span
            className="trace-info num"
            style={{ left: "clamp(68px," + point.x / 10 + "%,100% - 68px)" }}
          >
            {time(point.tick)} · {format(point.value)}
          </span>
        </>
      )}
      {axis && (
        <>
          <div className="trace-levels num">
            {min !== max ? (
              [max, (max + min) / 2, min].map((level, i) => (
                <span key={i}>{format(level)}</span>
              ))
            ) : (
              <span>{format(min)}</span>
            )}
          </div>
          <div className="trace-axis">
            {clockTicks(samples[0].tick, samples.at(-1)!.tick).map((tick) => {
              const first = samples[0].tick,
                span = Math.max(samples.at(-1)!.tick - first, 1),
                x = (5 + ((tick - first) * 990) / span) / 10;
              return (
                <span
                  key={tick}
                  className="num"
                  style={{ left: "clamp(18px, " + x + "%, 100% - 18px)" }}
                >
                  {time(tick)}
                </span>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
