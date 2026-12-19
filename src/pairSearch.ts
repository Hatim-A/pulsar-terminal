import { assets, byId, sectors } from "./market";

// The curated Memes watchlist crosses sectors, including several Solana tokens.
// A live session drops any the exchange does not list.
export const memeWatch = [
  "DOGE",
  "PEPE",
  "SHIB",
  "WIF",
  "BONK",
  "FLOKI",
  "TURBO",
  "BRETT",
  "PENGU",
  "POPCAT",
].filter((id) => byId[id]);

export const filters = ["All", "Starred", "Memes", ...sectors.slice(1)];

export function findPairs(input: string, group = "All", watch: string[] = []) {
  const query = input
    .trim()
    .toUpperCase()
    .replace(/^\$/, "")
    .replace(/[\s_\/-]/g, "");
  const candidates = assets.filter(({ id, sector }) => {
    if (group === "All") return true;
    if (group === "Starred") return watch.includes(id);
    if (group === "Memes") return memeWatch.includes(id);
    return sectors[sector] === group;
  });
  const exact = candidates.find(
    ({ id }) => query === id || query === id + "USDT",
  );
  const tickers = candidates.filter((coin) => {
    if (coin === exact) return false;
    const { id, name, sector } = coin;
    return (
      id.includes(query) ||
      (id + "USDT").startsWith(query) ||
      name.toUpperCase().replace(/\s/g, "").includes(query) ||
      (query.length >= 3 &&
        sectors[sector].toUpperCase().replace(/\s/g, "").includes(query))
    );
  });
  return { exact, tickers };
}
