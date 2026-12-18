import { memo, useId } from "react";
import { windowStart } from "./market";
import { tape } from "./store";
export const Spark = memo(
  function Spark({
    id,
    t,
    color,
    minutes = 0,
  }: {
    id: string;
    t: number;
    color: string;
    minutes?: number;
  }) {
    const gradient = useId();
    const start = windowStart(t, minutes);
    const points = Array.from(
      { length: 56 },
      (_, i) => tape[start + Math.floor(((t - start) * i) / 55)].quotes[id].p,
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
      <svg className="spark" viewBox="-1 -1 116 35" preserveAspectRatio="none">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={color} stopOpacity=".44" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={path + "V32H0Z"} fill={"url(#" + gradient + ")"} />
        <path
          d={path}
          vectorEffect="non-scaling-stroke"
          fill="none"
          stroke={color}
          className="spark-line"
          pathLength={1}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle
          cx="110"
          cy={28 - (25 * (points[points.length - 1] - min)) / (max - min || 1)}
          r="2.6"
          fill={color}
        />
      </svg>
    );
  },
  (a, b) =>
    a.id === b.id &&
    a.color === b.color &&
    a.minutes === b.minutes &&
    Math.floor(a.t / 4) === Math.floor(b.t / 4),
);
