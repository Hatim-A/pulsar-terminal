import { it, expect } from "vitest";
import { assets } from "../src/market";
import { findPairs, memeWatch } from "../src/pairSearch";

it("puts an exact USDT symbol or cashtag first without duplicating it", () => {
  for (const { id } of assets) {
    for (const q of [
      id,
      "$" + id,
      id + "USDT",
      id + "/usdt",
      id + "-USDT",
      " " + id.toLowerCase() + " / USDT ",
    ]) {
      const { exact, tickers } = findPairs(q);
      expect(exact?.id).toBe(id);
      expect(tickers.some((coin) => coin === exact)).toBe(false);
    }
  }
  expect(findPairs("BTC/ETH").exact).toBeUndefined();
  expect(findPairs("PEPE/us").tickers[0]?.id).toBe("PEPE");
});
it("filters partial names, favorite pairs and overlapping Solana memes", () => {
  const ids = (q: string, g?: string, w?: string[]) =>
    findPairs(q, g, w).tickers.map(({ id }) => id);
  expect(ids("Shiba Inu")).toEqual(["SHIB"]);
  expect(ids("", "Starred", ["SOL"])).toEqual(["SOL"]);
  expect(ids("", "Memes").sort()).toEqual([...memeWatch].sort());
  expect(ids("", "Solana")).toContain("BONK");
  expect(findPairs("BONK", "Majors").exact).toBeUndefined();
  expect(ids("defi")).toContain("UNI");
});
