import { expect, it } from "vitest";
import { capMap } from "../src/treemap";
import { assets } from "../src/market";
it.each([2.25, 1, 0.4])(
  "fills the canvas with disjoint cap-weighted tiles at aspect %d",
  (aspect) => {
    const boxes = capMap(assets, aspect);
    const total = assets.reduce((sum, s) => sum + s.cap, 0);
    expect(Object.keys(boxes)).toHaveLength(assets.length);
    for (const s of assets) {
      const box = boxes[s.id];
      expect((box.width * box.height) / 10000).toBeCloseTo(s.cap / total, 10);
      expect(
        Math.max(box.left + box.width, box.top + box.height),
      ).toBeLessThanOrEqual(100.000001);
      for (const t of assets) {
        if (t === s) continue;
        const other = boxes[t.id];
        if (
          box.left + box.width <= other.left + 1e-8 ||
          other.left + other.width <= box.left + 1e-8
        )
          continue;
        expect(
          Math.min(
            other.top + other.height - box.top,
            box.top + box.height - other.top,
          ),
        ).toBeLessThan(1e-8);
      }
    }
  },
);
