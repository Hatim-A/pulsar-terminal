import type { ReactNode } from "react";
import { useRef, useEffect } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { dir, pct, price } from "./market";
const colors: Record<string, string> = {
  NVDA: "#8dd500",
  AAPL: "#fff",
  MSFT: "#202534",
  TSLA: "#ec3145",
  AMZN: "#212e40",
  GOOGL: "#fff",
  META: "#1475f8",
  AMD: "#ed3842",
  NFLX: "#340508",
};
export function Logo({ id, size = 30 }: { id: string; size?: number }) {
  const shape: Record<string, ReactNode> = {
    NVDA: (
      <path
        fill="#101806"
        fillRule="evenodd"
        d="M1 11q11-10 22 0-2 6-10 7-6 0-8-6 6-7 13-1-1 3-5 4-3 0-4-3 2-3 5 0l-2 1q2 1 4-2-5-4-9 1 5 10 14-1Q11 4 3 11q2 7 9 9h-2Q3 19 1 11"
      />
    ),
    AAPL: (
      <path
        fill="#101114"
        d="M16 1q0 4-4 5 0-4 4-5M12 7Q19 4 21 9q-5 4 0 8-3 7-6 5-3-1-6 0-4 1-6-8Q2 4 12 7"
      />
    ),
    MSFT: (
      <>
        {["#f35325", "#81bc06", "#05a6f0", "#ffba08"].map((c, i) => (
          <rect
            key={c}
            x={i % 2 ? 12.6 : 2}
            y={i > 1 ? 12.6 : 2}
            width="9.4"
            height="9.4"
            fill={c}
          />
        ))}
      </>
    ),
    TSLA: (
      <path
        fill="white"
        d="M1 5Q12 1 23 5L22 6Q12 2 2 6M2 7Q7 5 11 6L12 8 13 6Q17 5 22 7L20 10Q18 8 15 8L12 23 9 8Q6 8 4 10"
      />
    ),
    AMZN: (
      <>
        <text x="5" y="16" fontWeight="900" fontSize="21" fill="white">
          a
        </text>
        <path
          d="M2 17Q11 25 22 17M18 17H22V21"
          fill="none"
          stroke="#ffac32"
          strokeWidth="1.8"
        />
      </>
    ),
    GOOGL: (
      <>
        <circle
          cx="12"
          cy="12"
          r="8"
          fill="none"
          stroke="#4285f4"
          strokeWidth="4"
          strokeDasharray="43 8"
        />
        <path
          d="M6 17A8 8 0 0 0 17 18"
          stroke="#34a853"
          strokeWidth="4"
          fill="none"
        />
        <path d="M5 8Q3 12 6 17" stroke="#fbbc05" strokeWidth="4" fill="none" />
        <path d="M5 9Q9 0 18 6" stroke="#ea4335" strokeWidth="4" fill="none" />
        <path d="M12 12H22" stroke="#4285f4" strokeWidth="4" />
      </>
    ),
    META: (
      <path
        stroke="white"
        strokeWidth="2.6"
        fill="none"
        d="M12 12C17 2 21 8 22 15Q22 21 17 18C13 15 9 3 5 8Q0 16 4 18Q8 20 12 12Z"
      />
    ),
    AMD: (
      <path fill="white" d="M3 3H21V21L16 16V8H8ZM3 12L8 7V16H17L12 21H3Z" />
    ),
  };
  return (
    <span
      className="logo"
      style={{
        width: size,
        height: size,
        background: colors[id] || "var(--tint)",
        fontSize: size * 0.38,
      }}
    >
      {shape[id] ? (
        <svg viewBox="0 0 24 24" width="78%">
          {shape[id]}
        </svg>
      ) : (
        id.slice(0, 2)
      )}
    </span>
  );
}
export function Mark({ v }: { v: number }) {
  return (
    <span className={"num inline-flex items-center gap-1 " + dir(v)}>
      {v >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
      {pct(v)}
    </span>
  );
}
export function Last({ p }: { p: number }) {
  const el = useRef<HTMLSpanElement>(null),
    prev = useRef(p);
  useEffect(() => {
    if (
      prev.current !== p &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      el.current?.animate(
        [
          { color: p > prev.current ? "var(--up)" : "var(--down)" },
          { color: "var(--ink)" },
        ],
        { duration: 650 },
      );
    prev.current = p;
  }, [p]);
  return (
    <span ref={el} className="num">
      {price(p)}
    </span>
  );
}
