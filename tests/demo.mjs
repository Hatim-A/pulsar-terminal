import { gallery } from "./gallery.mjs";
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const frames = "captures/movie";
mkdirSync(frames, { recursive: true });
mkdirSync("docs/images", { recursive: true });
let index = 0;
const files = [];
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 920 } });
  // Keep the ⌘ K shortcut hint in the gallery whatever system records it.
  await p.addInitScript(() =>
    Object.defineProperty(Navigator.prototype, "platform", {
      get: () => "MacIntel",
    }),
  );
  p.setDefaultTimeout(35000);
  p.on("pageerror", console.error);
  const click = (selector) => p.locator(selector).first().click();
  async function take(duration = 20, label = "", delay = 0) {
    const name = String(index++).padStart(3, "0") + ".png";
    await p.waitForTimeout(delay);
    await p.screenshot({ path: frames + "/" + name });
    files.push("file " + name + "\nduration " + duration / 100);
    if (label) {
      gallery(label, frames + "/" + name);
      console.log(label);
    }
  }
  await p.goto((process.env.URL || "http://localhost:4173/") + "?feed=sim");
  await p.locator(".trade").waitFor();
  await p.locator(".boot").waitFor({ state: "hidden" });
  await p.evaluate(() => document.fonts.ready);
  await take(125, "terminal", 260);
  await click(".add-symbol");
  await p.locator(".pair-filters").getByText("Memes", { exact: true }).click();
  await p.mouse.move(1, 1);
  await take(135, "markets", 440);
  await p
    .locator(".pair-result button:first-child")
    .filter({ hasText: "PEPE" })
    .click();
  await click(".unit-picker button:last-child");
  await p.getByLabel("USDT budget", { exact: true }).fill("100");
  await p.keyboard.press("Tab");
  await p.mouse.move(1, 1);
  await take(155, "budget", 680);
  await click(".watch button:first-child");
  await p.waitForTimeout(400);
  await click(".benchmarks button:nth-child(2)");
  await p.mouse.move(1, 1);
  await take(130, "compare", 700);
  await click('[title="Close comparison"]');
  await click('[title="Pick a price"]');
  await p.locator(".price-surface").click({ position: { x: 318, y: 142 } });
  await p.mouse.move(1, 1);
  await take(100, "price-actions", 320);
  await click('[title="Close price actions"]');
  await click(".watch-sort");
  await p.mouse.move(1, 1);
  await take(55, "leaders", 400);
  await click(".watch-sort");
  await click(".watch-sort");
  await p.keyboard.press("f");
  await take(95, "focus", 510);
  await p.keyboard.press("f");
  await p.waitForTimeout(480);
  await click(".trade");
  await take(95, "trade");
  await click(".tabs button:nth-child(3)");
  await click(".open-fill");
  await p.mouse.move(0, 0);
  // A separate multi-level receipt comes from check:flow.
  await take(135, "", 720);
  await click('[title="Close"]');
  await click(".tabs button:first-child");
  await click(".exit-btn");
  await p.getByLabel("Exit quantity").fill("10");
  await take(115, "exits", 770);
  await click(".exit-form [type=submit]");
  await p.mouse.move(1, 1);
  await take(115, "protected", 550);
  await click(".tabs button:first-child");
  await click(".depth-btn");
  await take(55, "depth", 420);
  for (const angle of [6, -9, -21, -35, -14, 2, 20]) {
    await p.locator(".landscape input").fill(String(angle));
    await take(13);
  }
  await click('[title="Expand depth"]');
  await click(".depth-lab canvas");
  await p.mouse.move(1, 1);
  await take(120, "liquidity", 470);
  await click('[title="Close depth"]');
  await click("nav button:nth-child(7)");
  await p.locator(".flow-field canvas").waitFor();
  await p.mouse.move(0, 0);
  await take(135, "flow", 500);
  await click(".flow-field canvas");
  await p.mouse.move(0, 0);
  await take(90, "", 330);
  await click("nav button:nth-child(2)");
  await p.locator(".universe div canvas").waitFor();
  await p.mouse.move(0, 0);
  await take(200, "galaxy", 1150);
  await click('[aria-label^="Fly to BTC "]');
  for (let i = 0; i < 5; i++) await take(13);
  await take(170, "flight", 1100);
  await click(".tour");
  await p.mouse.move(1, 1);
  await take(20);
  await take(110, "", 1150);
  await click("nav button:nth-child(3)");
  await p.mouse.move(0, 0);
  await take(120, "heatmap", 600);
  await p.getByText("Market cap", { exact: true }).last().click();
  await p.mouse.move(1, 1);
  await take(120, "mosaic", 740);
  await p.getByText("Daily move", { exact: true }).last().click();
  await take(20);
  await take(90, "rank", 550);
  await click(".heat-window button:first-child");
  await take(70, "momentum", 800);
  await click("nav button:nth-child(4)");
  await p.mouse.move(1, 1);
  await take(120, "radar", 1100);
  await click(".sector-list button:last-child");
  await take(70, "sector", 900);
  await click("nav button:nth-child(5)");
  await p.mouse.move(1, 1);
  await take(120, "portfolio", 1100);
  await click(".allocation-list button:nth-child(2)");
  await click(".equity-bar .compact-tabs button:last-child");
  await take(75, "allocation", 880);
  await click("nav button:nth-child(6)");
  await p.locator(".earth canvas").waitFor();
  await click('[data-event="2890"]');
  await p.mouse.move(1, 1);
  await take(110, "atlas", 1150);
  await click('[data-event="2395"]');
  await p.mouse.move(1, 1);
  await take(16);
  await take(16);
  await take(115, "atlas-focus", 1100);
  await click("nav button:first-child");
  await click(".replay");
  for (const t of [1680, 1760, 1840, 1920, 2000, 2080, 2160, 2240, 2320]) {
    await p.locator(".playbar input").fill(String(t));
    await take(t === 2320 ? 80 : 16, t === 2320 ? "replay" : "", 80);
  }
  await click(".replay");
  await take(58);
  await click(".crash");
  await p.mouse.move(0, 0);
  await take(100, "crash", 490);
  await take(44);
  await click(".crash");
  await take(68);
  writeFileSync(frames + "/frames.txt", files.join("\n") + "\n");
} finally {
  await browser.close();
}
