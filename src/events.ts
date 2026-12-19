import { assets, sectors, start, type Frame, type News } from "./market";
import { sampleSeries } from "./analytics";
// Fictional reporting locations for the simulated news wire.
export const exchange = { city: "Singapore", lon: 103.82, lat: 1.35 };
const desks: Record<number, [string, number, number]> = {
  182: ["Paris", 2.35, 48.86],
  472: ["Frankfurt", 8.68, 50.11],
  801: ["Austin", -97.74, 30.27],
  1204: ["Basel", 7.59, 47.56],
  1560: ["Dublin", -6.26, 53.35],
  1814: ["Riyadh", 46.68, 24.71],
  2172: ["Taipei", 121.56, 25.04],
  2395: ["Dubai", 55.27, 25.2],
  2670: ["São Paulo", -46.63, -23.55],
  2890: ["London", -0.12, 51.51],
  2960: ["Madrid", -3.7, 40.42],
  3087: ["Santa Clara", -121.95, 37.35],
  3257: ["Seoul", 126.98, 37.57],
  3460: ["Toronto", -79.38, 43.65],
  3650: ["Singapore", 103.82, 1.35],
  3922: ["Menlo Park", -122.18, 37.45],
  4122: ["Zurich", 8.54, 47.37],
  4424: ["Boston", -71.06, 42.36],
};
// A move seen in live prices has no newsroom. It is pinned to the financial
// centre whose trading day was under way at that hour, UTC.
const sessions: [number, string, number, number][] = [
  [0, "Tokyo session", 139.69, 35.69],
  [3, "Hong Kong session", 114.17, 22.32],
  [7, "London session", -0.12, 51.51],
  [13, "New York session", -74.01, 40.71],
  [20, "San Francisco session", -122.42, 37.77],
  [22, "Sydney session", 151.21, -33.87],
];
const session = (tick: number) => {
  const hour = new Date((start + tick * 5) * 1000).getUTCHours();
  const [, ...place] = sessions.findLast(([from]) => hour >= from)!;
  return place;
};
export function report(news: News) {
  const location = news.observed
    ? session(news.tick)
    : news.crash
      ? undefined
      : desks[news.tick % 4560];
  const [city, lon, lat] = location ?? [
    exchange.city,
    exchange.lon,
    exchange.lat,
  ];
  return {
    ...news,
    city,
    lon,
    lat,
    tag: news.id ?? sectors[news.sector ?? -1] ?? "Market",
  };
}
export type Report = ReturnType<typeof report>;
export function wire(tape: Frame[], through: number) {
  return tape
    .slice(0, through + 1)
    .flatMap((f) => (f.news ? [report(f.news)] : []))
    .reverse();
}
export function response(tape: Frame[], item: Report, through: number) {
  const names = assets.filter((s) =>
    item.id
      ? s.id === item.id
      : item.sector === undefined || s.sector === item.sector,
  );
  const before = tape[item.tick - 1].quotes;
  const end = Math.min(item.tick + 60, through);
  const change = (id: string, tick: number) =>
    100 * (tape[tick].quotes[id].p / before[id].p - 1);
  const points = sampleSeries(
    Math.max(0, item.tick - 60),
    end,
    (t) => names.reduce((n, s) => n + change(s.id, t), 0) / names.length,
  );
  const rows = names
    .map((s) => ({ s, move: change(s.id, end) }))
    .sort((a, b) => Math.abs(b.move) - Math.abs(a.move));
  return { rows, end, points };
}
