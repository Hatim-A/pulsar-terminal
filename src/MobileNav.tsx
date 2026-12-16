import { useEffect, useState } from "react";
import {
  ArrowUp,
  ChartCandlestick,
  ArrowLeftRight,
  Layers,
  Wallet,
  List,
} from "lucide-react";

const destinations = [
  ["Top", ArrowUp, -1],
  ["Chart", ChartCandlestick, 1],
  ["Trade", ArrowLeftRight, 5],
  ["Book", Layers, 2],
  ["Holdings", Wallet, 4],
  ["Watch", List, 0],
] as const;
export function MobileNav() {
  const [current, active] = useState(-1);
  useEffect(() => {
    const query = matchMedia("(max-width:959px)");
    let raf = 0;
    const refresh = () => {
      raf = 0;
      if (!query.matches || window.scrollY < 140) {
        active(-1);
        return;
      }
      const panels = [
        ...document.querySelectorAll<HTMLElement>(".desk section"),
      ];
      const top = innerHeight * 0.36;
      const next = panels.find((p) => {
        const rect = p.getBoundingClientRect();
        return rect.top <= top && rect.bottom > top;
      });
      if (next) active(Number(next.className.match(/panel(\d)/)?.[1]));
    };
    function request() {
      if (!raf) raf = requestAnimationFrame(refresh);
    }
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
    refresh();
    return () => {
      removeEventListener("scroll", request);
      removeEventListener("resize", request);
      cancelAnimationFrame(raf);
    };
  }, []);
  if (current < 0) return null;
  return (
    <div role="navigation" aria-label="Jump to panel" className="mobile-nav">
      {destinations.map(([label, Icon, id]) => (
        <button
          key={id}
          className={current === id ? "on" : ""}
          onClick={() => {
            const behavior = matchMedia("(prefers-reduced-motion:reduce)")
              .matches
              ? "instant"
              : "smooth";
            if (id === -1) window.scrollTo({ top: 0, behavior });
            else
              document
                .querySelector(".panel" + id)
                ?.scrollIntoView({ behavior, block: "center" });
          }}
        >
          <Icon size={16} />
          {label}
        </button>
      ))}
    </div>
  );
}
