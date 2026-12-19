import { useLayoutEffect, useRef, type RefObject } from "react";

// Slides reordered rows from their old places to their new ones. Rows carry
// data-flip with a stable key. The slide is a transform animation, which the
// compositor runs, so a list that reorders every second costs one layout read
// per reorder instead of script and style work on every frame.
export function useFlip(
  container: RefObject<HTMLElement | null>,
  order: string,
  duration: number,
) {
  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const previous = tops.current;
    const next = new Map<string, number>();
    const moves: [HTMLElement, number][] = [];
    for (const row of root.querySelectorAll<HTMLElement>("[data-flip]")) {
      const top = row.offsetTop;
      const before = previous.get(row.dataset.flip!);
      next.set(row.dataset.flip!, top);
      if (before !== undefined && before !== top)
        moves.push([row, before - top]);
    }
    tops.current = next;
    if (!duration) return;
    for (const [row, delta] of moves) {
      let offset = delta;
      // A row still sliding starts from where it is on screen.
      const running = row.getAnimations().find((a) => a.id === "flip");
      if (running) {
        offset += new DOMMatrixReadOnly(getComputedStyle(row).transform).m42;
        running.cancel();
      }
      row.animate(
        [{ transform: `translateY(${offset}px)` }, { transform: "none" }],
        { id: "flip", duration, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
      );
    }
  }, [container, order, duration]);
}
