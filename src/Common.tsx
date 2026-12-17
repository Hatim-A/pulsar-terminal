import { useRef, useEffect } from "react";

import { get } from "./store";
import { quote } from "./market";
export const coinIcon = (id: string) =>
  import.meta.env.BASE_URL + "coins/" + id + ".svg";
export function Logo({ id, size = 30 }: { id: string; size?: number }) {
  return (
    <span
      className="logo coin-icon"
      data-token={id}
      style={{ width: size, height: size }}
    >
      <img
        src={coinIcon(id)}
        alt=""
        draggable={false}
        width={size}
        height={size}
      />
    </span>
  );
}
export function Last({ p, id }: { p: number; id: string }) {
  const el = useRef<HTMLSpanElement>(null),
    prev = useRef(p);
  useEffect(() => {
    if (
      prev.current !== p &&
      !get().replay &&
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
  const formatted = quote(id, p);
  return (
    <span className="num">
      {formatted.slice(0, -2)}
      <span ref={el}>{formatted.slice(-2)}</span>
    </span>
  );
}
