import { stocks, sectors, type Frame, type News } from "./market";
import { sampleSeries } from "./analytics";
// Fictional reporting locations for the simulated news wire.
export const exchange = { city: "New York", lon: -74, lat: 40.71 };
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
export function report(news: News) {
  const location = news.shock === -0.064 ? undefined : desks[news.tick];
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
  const names = stocks.filter((s) =>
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
