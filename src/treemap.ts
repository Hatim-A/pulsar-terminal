import type { Asset } from "./market";

type Box = { left: number; top: number; width: number; height: number };

// Bisect the longer dimension near half the remaining capitalization.
// Output units are percentages. Using the real aspect ratio keeps names legible.
export function capMap(companies: Asset[], aspect: number) {
  const rects: Record<string, Box> = {};
  const sorted = companies.slice().sort((a, b) => b.cap - a.cap);
  const prefix = [0];
  for (const s of sorted) prefix.push(prefix.at(-1)! + s.cap);
  function split(start: number, end: number, box: Box) {
    if (end - start === 1) {
      rects[sorted[start].id] = box;
      return;
    }
    const total = prefix[end] - prefix[start];
    let mid = start + 1;
    const diff = (i: number) => Math.abs(prefix[i] - prefix[start] - total / 2);
    while (mid + 1 < end && diff(mid + 1) < diff(mid)) mid++;
    const fraction = (prefix[mid] - prefix[start]) / total;
    const { left, top, width, height } = box;
    if (width * aspect >= height) {
      const dx = width * fraction;
      split(start, mid, { ...box, width: dx });
      split(mid, end, { ...box, left: left + dx, width: width - dx });
    } else {
      const dy = height * fraction;
      split(start, mid, { ...box, height: dy });
      split(mid, end, { ...box, top: top + dy, height: height - dy });
    }
  }
  if (sorted.length)
    split(0, sorted.length, { left: 0, top: 0, width: 100, height: 100 });
  return rects;
}
