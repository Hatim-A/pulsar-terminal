import { summary, type Account } from "./broker";
import { assets, windowStart, dayMove, type Frame, type Asset } from "./market";

export type Sample = { tick: number; value: number };
export function sampleSeries(
  start: number,
  end: number,
  getValue: (tick: number) => number,
  limit = 240,
): Sample[] {
  const count = Math.min(end - start, limit);
  return Array.from({ length: count + 1 }, (_, i) => {
    const tick = start + Math.round(((end - start) * i) / (count || 1));
    return { tick, value: getValue(tick) };
  });
}
export function perfSeries(
  tape: Frame[],
  accounts: Map<number, Account>,
  end: number,
  start: number,
) {
  const events = [...accounts.keys()]
    .filter((t) => t <= end)
    .sort((a, b) => a - b);
  let index = 0;
  return sampleSeries(
    start,
    end,
    (t) => {
      while (events[index + 1] <= t) index++;
      return summary(accounts.get(events[index])!, tape[t]).total;
    },
    480,
  );
}
export function momentum(
  tape: Frame[],
  stock: Asset,
  end: number,
  minutes: number,
) {
  if (!minutes) return dayMove(tape, stock.id, end);
  const initial = tape[windowStart(end, minutes)].quotes[stock.id].p;
  return (tape[end].quotes[stock.id].p / initial - 1) * 100;
}
const bearings = assets.map((s) => {
  const group = assets.filter((st) => st.sector === s.sector);
  return s.sector * 60 + ((group.indexOf(s) + 0.5) * 60) / group.length - 120;
});
export function radarData(tape: Frame[], end: number, minutes: number) {
  const rows = assets.map((s, i) => ({
    s,
    angle: bearings[i],
    value: momentum(tape, s, end, minutes),
  }));
  const peak = Math.max(...rows.map((row) => Math.abs(row.value)));
  const unit = minutes === 5 ? 0.5 : 1;
  const ceiling = Math.max(unit, Math.ceil(peak / unit) * unit);
  return { rows, ceiling };
}
