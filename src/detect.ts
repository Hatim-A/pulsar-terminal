import { assets, sectors, type Frame, type News } from "./market";

// A live session has no newsroom. Instead it reports large moves it sees in
// real prices: a single coin over five minutes, a sector or the whole market
// over fifteen. Each headline describes what the prices did, nothing more.
const SHORT = 60,
  LONG = 180;
const COOLDOWN = { coin: 360, sector: 540, market: 720 };
// At most one report every five minutes, so a broad move reads as one story.
const SPACING = 60;

const verbs = (move: number) => {
  const size = Math.abs(move);
  if (move > 0) return size >= 6 ? "surges" : size >= 3 ? "jumps" : "rises";
  return size >= 6 ? "plunges" : size >= 3 ? "slides" : "falls";
};
const span = (ticks: number) => (ticks === SHORT ? "five" : "fifteen");
// Calmer coins report smaller moves. Beta comes from the asset table.
export const threshold = (beta: number) => Math.max(1, 0.8 * beta);

export function detector() {
  const last: Record<string, number> = {};
  let previous = -Infinity;
  const ready = (key: string, t: number, wait: number) =>
    t - (last[key] ?? -Infinity) >= wait;
  return function detect(frames: Frame[], t: number): News | undefined {
    if (t < LONG || t - previous < SPACING) return;
    const now = frames[t].quotes;
    const change = (id: string, ticks: number) =>
      (now[id].p / frames[t - ticks].quotes[id].p - 1) * 100;
    const emit = (key: string, news: Omit<News, "tick">) => {
      last[key] = previous = t;
      return { ...news, tick: t, observed: true };
    };
    const long = assets.map((s) => change(s.id, LONG));
    const market = long.reduce((a, b) => a + b, 0) / long.length;
    if (Math.abs(market) >= 1.2 && ready("market", t, COOLDOWN.market))
      return emit("market", {
        headline:
          "Crypto market " +
          (market > 0 ? "climbs " : "drops ") +
          Math.abs(market).toFixed(1) +
          "% in " +
          span(LONG) +
          " minutes",
        shock: market / 100,
      });
    let best: { key: string; score: number; news: Omit<News, "tick"> } | null =
      null;
    sectors.forEach((name, i) => {
      const members = assets.flatMap((s, j) =>
        s.sector === i ? [long[j]] : [],
      );
      if (members.length < 2) return;
      const move = members.reduce((a, b) => a + b, 0) / members.length;
      const score = Math.abs(move) / 2;
      if (score >= 1 && ready("sector" + i, t, COOLDOWN.sector))
        if (!best || score > best.score)
          best = {
            key: "sector" + i,
            score,
            news: {
              sector: i,
              headline:
                name +
                (move > 0 ? " rally " : " sell off ") +
                Math.abs(move).toFixed(1) +
                "% in " +
                span(LONG) +
                " minutes",
              shock: move / 100,
            },
          };
    });
    for (const s of assets) {
      const move = change(s.id, SHORT);
      const score = Math.abs(move) / threshold(s.beta);
      if (
        score >= 1 &&
        ready(s.id, t, COOLDOWN.coin) &&
        (!best || score > best.score)
      )
        best = {
          key: s.id,
          score,
          news: {
            id: s.id,
            headline:
              s.id +
              " " +
              verbs(move) +
              " " +
              Math.abs(move).toFixed(1) +
              "% in " +
              span(SHORT) +
              " minutes",
            shock: move / 100,
          },
        };
    }
    const found = best as { key: string; news: Omit<News, "tick"> } | null;
    return found ? emit(found.key, found.news) : undefined;
  };
}
