import type {
  IChartApi,
  ISeriesApi,
  IPrimitivePaneView,
  ISeriesPrimitive,
} from "lightweight-charts";
import { flowWindow, profile } from "./flow";
import { quote, byId, compactUnits } from "./market";
import { get, tape } from "./store";

// A native Lightweight Charts primitive keeps the profile in the price space
// of the candles. The library also includes it in its composite PNG export.
export function volumeProfile(
  chart: IChartApi,
  main: ISeriesApi<"Line"> | ISeriesApi<"Candlestick">,
  symbol: string,
  interval: number,
  colors: string[],
  caption: HTMLSpanElement | null,
): ISeriesPrimitive {
  const [, , accent, , blue] = colors;
  let key = "",
    data: ReturnType<typeof profile> | undefined;
  const view: IPrimitivePaneView = {
    zOrder: () => "bottom",
    renderer: () => ({
      draw(target) {
        const range = chart.timeScale().getVisibleLogicalRange();
        if (!range) return;
        const ticks = 12 * interval;
        const first = Math.max(0, Math.ceil(range.from) * ticks);
        const last = Math.min(
          get().frame.t,
          (Math.floor(range.to) + 1) * ticks - 1,
        );
        target.useMediaCoordinateSpace(
          ({ context: ctx, mediaSize: { width, height } }) => {
            const n = Math.min(64, Math.max(21, Math.floor(height / 7.7)));
            const id = [first, last, n].join("-");
            if (id !== key) {
              data =
                first <= last
                  ? profile(flowWindow(tape, symbol, first, last), n)
                  : undefined;
              key = id;
              if (caption) {
                caption.textContent = data
                  ? "POC " + quote(symbol, data.poc.low)
                  : "";
                caption.title = data
                  ? "Most traded price range · $" +
                    quote(symbol, data.poc.low) +
                    " – $" +
                    quote(symbol, data.poc.high) +
                    " · " +
                    compactUnits(symbol, data.poc.total) +
                    " " +
                    symbol
                  : "";
              }
            }
            if (!data || data.rows.length < 2) return;
            const max = Math.min(138, width * (width < 350 ? 0.126 : 0.17));
            const alpha = width < 350 ? 0.37 : 0.53;
            ctx.save();
            for (const row of data.rows) {
              if (!row.total) continue;
              const a = main.priceToCoordinate(
                  (row.high + 0.5) / byId[symbol].scale,
                ),
                b = main.priceToCoordinate(
                  (row.low - 0.5) / byId[symbol].scale,
                );
              if (a == null || b == null || a > height || b < 0) continue;
              const y = Math.round(a),
                h = Math.max(0.6, Math.round(b) - y - 1);
              const w = (max * row.total) / data.poc.total;
              const split = (w * (row.up + row.neutral / 2)) / row.total;
              if (row === data.poc) {
                ctx.fillStyle = accent;
                ctx.globalAlpha = 0.08;
                ctx.fillRect(0, y, width, h);
                ctx.fillStyle = accent;
                ctx.globalAlpha = 0.45;
                ctx.fillRect(0, y + h / 2, width, 0.7);
              }
              ctx.globalAlpha = row === data.poc ? 0.82 : alpha;
              ctx.fillStyle = blue;
              ctx.fillRect(0, y, split, h);
              ctx.fillStyle = accent;
              ctx.fillRect(split, y, w - split, h);
            }
            ctx.restore();
          },
        );
      },
    }),
  };
  const views = [view];
  return { paneViews: () => views };
}
