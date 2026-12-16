import { useRef, useState, type ReactNode, type PointerEvent } from "react";
import { Grip, Save, RotateCcw } from "lucide-react";
import { set, useDesk, notify } from "./store";
const defaults = {
  order: [0, 3, 1, 4, 2, 5],
  widths: [22, 23],
  heights: [74, 70, 58],
};
const labels = [
  "Watchlist",
  "Chart",
  "Order book",
  "Market",
  "Portfolio",
  "Order entry",
];
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
export function Layout({ children }: { children: ReactNode[] }) {
  const [layout, update] = useState<typeof defaults>(
    () => JSON.parse(localStorage.layout || "null") ?? defaults,
  );
  const [origin, pick] = useState(-1);
  const { order, widths, heights } = layout;
  const edit = useDesk((s) => s.editing),
    focus = useDesk((s) => s.focusMode),
    limit = useDesk((s) => s.kind === "Limit");
  const ticketHeight = limit
    ? "clamp(327px, 42vh, 390px)"
    : "clamp(291px, 37vh, 355px)";
  const container = useRef<HTMLElement>(null);
  function drag(e: PointerEvent, index: number) {
    e.preventDefault();
    const el = container.current!,
      rect = el.getBoundingClientRect();
    function move(e: globalThis.PointerEvent) {
      const w = widths.slice(),
        h = heights.slice();
      if (index < 3)
        h[index] = clamp(100 * ((e.clientY - rect.y) / rect.height), 26, 76);
      else
        w[index - 3] = clamp(
          (100 *
            (index === 3 ? e.clientX - rect.left : rect.right - e.clientX)) /
            rect.width,
          19,
          32,
        );
      update({ widths: w, heights: h, order });
    }
    window.addEventListener("pointermove", move);
    window.addEventListener(
      "pointerup",
      () => window.removeEventListener("pointermove", move),
      { once: true },
    );
  }
  function swap(i: number) {
    if (origin < 0) {
      pick(i);
      return;
    }
    const list = order.slice();
    [list[i], list[origin]] = [list[origin], list[i]];
    update({ ...layout, order: list });
    pick(-1);
  }
  const [left, right] = widths;
  return (
    <>
      {edit && (
        <div className="editing">
          <span>Drag panels to swap · Drag dividers to resize</span>
          <button onClick={() => update(defaults)}>
            <RotateCcw />
            Reset
          </button>
          <button
            onClick={() => {
              update(JSON.parse(localStorage.layout || "null") ?? defaults);
              set({ editing: false });
            }}
          >
            Cancel
          </button>
          <button
            className="chosen"
            onClick={() => {
              localStorage.layout = JSON.stringify(layout);
              set({ editing: false });
              notify("Panel layout saved");
            }}
          >
            <Save />
            Save layout
          </button>
        </div>
      )}
      <main
        ref={container}
        className={"desk " + (edit ? "edit" : focus ? "focus" : "")}
        style={{
          gridTemplateRows:
            focus && !edit
              ? "minmax(0,1fr) calc(" +
                ticketHeight +
                " - var(--holdings) - var(--gap)) var(--holdings)"
              : undefined,
          gridTemplateColumns:
            focus && !edit
              ? "minmax(0,1fr) clamp(273px,25vw,425px)"
              : left + "fr " + (100 - left - right) + "fr " + right + "fr",
        }}
      >
        {[0, 1, 2].map((c) => {
          const top = c * 2,
            bottom = top + 1,
            entry = order[bottom] === 5;
          return (
            <div
              className="pair"
              key={c}
              style={{
                gridTemplateRows:
                  "minmax(0,1fr) " +
                  (entry && heights[c] === 58
                    ? ticketHeight
                    : "clamp(185px, " + (100 - heights[c]) + "%, 75%)"),
              }}
            >
              {[top, bottom].map((i) => (
                <section key={order[i]} className={"panel" + order[i]}>
                  {children[order[i]]}
                  {edit && (
                    <button
                      draggable
                      className={"grab " + (origin === i ? "taken" : "")}
                      onClick={() => swap(i)}
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", String(i));
                        pick(i);
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => swap(i)}
                      onDragEnd={() => pick(-1)}
                    >
                      <Grip />
                      {labels[order[i]]}
                    </button>
                  )}
                </section>
              ))}
              {edit && (
                <>
                  <div
                    className="divider horizontal"
                    onPointerDown={(e) => drag(e, c)}
                  />
                  {c !== 2 && (
                    <div
                      className="divider vertical"
                      onPointerDown={(e) => drag(e, c + 3)}
                    />
                  )}
                </>
              )}
            </div>
          );
        })}
      </main>
    </>
  );
}
