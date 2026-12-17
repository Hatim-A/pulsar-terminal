import { useState, useLayoutEffect, useRef } from "react";
import {
  BellPlus,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Plus,
  X,
  MousePointerClick,
} from "lucide-react";
import { dir, pct, quote, byId } from "./market";
import { useDesk, notify } from "./store";
import { armAlert, prefillLimit } from "./priceActions";
import { type Projector, useProjection } from "./Studies";

type Selection = { symbol: string; price: number; x: number };
export function PriceTool({
  plot,
  picked,
  pick,
  exit,
}: {
  plot: Projector;
  picked?: Selection;
  pick: (val: Selection) => void;
  exit: (draft?: boolean) => void;
}) {
  const symbol = useDesk((s) => s.symbol),
    mark = useDesk((s) => s.frame.quotes[s.symbol].p);
  const active = useDesk((s) =>
    s.alerts.some(
      (a) => a.symbol === s.symbol && a.threshold === picked?.price,
    ),
  );
  const surface = useRef<HTMLDivElement>(null);
  const [line, position] = useState(0);
  const [width, resize] = useState(0);
  const [pointer, move] = useState<number>();
  const value = picked?.price ?? mark;
  const delta = (value / mark - 1) * 100;
  useProjection(plot);
  useLayoutEffect(() => {
    const pane = plot.current?.chart.paneSize();
    if (pane && pane.width !== width) resize(pane.width);
    const y = plot.current?.main.priceToCoordinate(value / byId[symbol].scale);
    if (y != null && y !== line) position(y);
  });
  const order = (buy: boolean) => {
    prefillLimit(value, buy);
    exit(true);
    notify(
      "Review " +
        symbol +
        " " +
        (buy ? "buy" : "sell") +
        " limit · $" +
        quote(symbol, value),
    );
  };
  return (
    <div
      className="price-surface"
      ref={surface}
      onPointerMove={(e) => {
        if (picked || e.pointerType === "touch") return;
        const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
        move(y < (plot.current?.chart.paneSize().height ?? 0) ? y : undefined);
      }}
      onPointerLeave={() => move(undefined)}
      onPointerUp={(e) => {
        if (
          e.button !== 0 ||
          !plot.current ||
          (e.target as HTMLElement).closest(".price-card,.price-start")
        )
          return;
        const rect = e.currentTarget.getBoundingClientRect(),
          x = e.clientX - rect.left,
          y = e.clientY - rect.top;
        const { main, chart } = plot.current;
        const p = main.coordinateToPrice(y);
        if (
          !p ||
          p <= 0 ||
          x >= chart.paneSize().width ||
          y >= chart.paneSize().height
        )
          return;
        pick({ symbol, x, price: Math.round(p * byId[symbol].scale) });
      }}
    >
      {(picked || pointer !== undefined) && (
        <div
          className="pick-line"
          style={{ top: picked ? line : pointer, width }}
        >
          {picked && <i style={{ left: picked.x }} />}
        </div>
      )}
      {!picked ? (
        <button
          className="price-start"
          title="Use current price"
          onClick={() =>
            pick({
              symbol,
              x: (surface.current?.clientWidth ?? 240) / 2,
              price: mark,
            })
          }
        >
          <MousePointerClick size={15} /> Pick a price or use $
          {quote(symbol, mark)}
        </button>
      ) : (
        <div
          className="price-card"
          role="group"
          aria-label="Price actions"
          style={{
            left:
              "clamp(min(50%,126px)," + picked.x + "px,max(50%, 100% - 126px))",
            top:
              line >= (surface.current?.clientHeight ?? 285) / 2
                ? "max(3px," + (line - 138) + "px)"
                : "min(calc(100% - 132px)," + (line + 11) + "px)",
          }}
        >
          <div className="picked-heading">
            <b>{symbol}</b>
            <span className={"num " + dir(delta)}>{pct(delta)}</span>
            <small>from last</small>
            <button title="Close price actions" onClick={() => exit()}>
              <X size={15} />
            </button>
          </div>
          <div className="picked-level">
            <button
              title="One tick lower"
              disabled={value <= 1}
              onClick={() => pick({ ...picked, price: value - 1 })}
            >
              <Minus size={15} />
            </button>
            <strong className="num">${quote(symbol, value)}</strong>
            <button
              title="One tick higher"
              onClick={() => pick({ ...picked, price: value + 1 })}
            >
              <Plus size={15} />
            </button>
          </div>
          <div className="picked-actions">
            <button
              className="up"
              title="Prepare buy limit"
              onClick={() => order(true)}
            >
              <ArrowUpRight size={14} />
              Buy limit
            </button>
            <button
              className="down"
              title="Prepare sell limit"
              onClick={() => order(false)}
            >
              <ArrowDownRight size={14} />
              Sell limit
            </button>
            <button
              title="Set price alert"
              disabled={active}
              onClick={() => {
                if (armAlert(value)) {
                  notify(symbol + " alert set · $" + quote(symbol, value));
                  exit();
                }
              }}
            >
              <BellPlus size={13} />
              {active ? "Set" : "Alert"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
