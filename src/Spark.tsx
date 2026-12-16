import { memo } from "react";
import { tape } from "./store";
export const Spark = memo(
  function Spark({ id, t, color }: { id: string; t: number; color: string }) {
    const points = Array.from(
      { length: 56 },
      (_, i) => tape[Math.floor((t * i) / 55)].quotes[id].p,
    );
    const min = Math.min(...points),
      max = Math.max(...points);
    const path = points
      .map(
        (p, i) =>
          (i ? "L" : "M") +
          i * 2 +
          " " +
          (28 - (25 * (p - min)) / (max - min || 1)),
      )
      .join("");
    return (
      <svg className="spark" viewBox="0 0 110 32" preserveAspectRatio="none">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={color} stopOpacity=".28" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={path + "V32H0Z"} fill={"url(#" + id + ")"} />
        <path
          d={path}
          vectorEffect="non-scaling-stroke"
          fill="none"
          stroke={color}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  },
  (a, b) =>
    a.id === b.id &&
    a.color === b.color &&
    Math.floor(a.t / 4) === Math.floor(b.t / 4),
);
