import { useState } from "react";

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
// The last digits flash the direction of a change. A colored copy fades out
// over them, which the compositor can animate without repainting the row.
// Alternating two identical animations restarts the fade on every change.
export function Last({ p, id }: { p: number; id: string }) {
  const [seen, see] = useState({ p, flash: "" });
  if (seen.p !== p)
    see({
      p,
      flash: get().replay
        ? ""
        : (p > seen.p ? " up" : " down") +
          (seen.flash.endsWith(" a") ? " b" : " a"),
    });
  const formatted = quote(id, p),
    tail = formatted.slice(-2);
  return (
    <span className="num">
      {formatted.slice(0, -2)}
      <span className={"flash" + seen.flash} data-digits={tail}>
        {tail}
      </span>
    </span>
  );
}
