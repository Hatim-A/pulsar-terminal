import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const root = "captures/" + (process.argv[2] || "studies");
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const w of (process.env.WIDTHS || "1440,390,960,320")
    .split(",")
    .map(Number)) {
    const p = await browser.newPage({
      viewport: { width: w, height: w === 1440 ? 920 : w < 960 ? 844 : 720 },
      hasTouch: w < 960,
      reducedMotion: w < 960 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(35000);
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(e.message);
    });
    const click = (s) => p.locator(s).first().click();
    const key = (k) => p.keyboard.press(k);
    const snap = async (name, delay = 450) => {
      await p.mouse.move(0, 0);
      await p.waitForTimeout(delay);
      await p.screenshot({ path: root + "/" + w + "-" + name + ".png" });
      const faults = await p.evaluate(() => {
        const report = {};
        for (const s of [
          ".ticker",
          ".ticket",
          ".toolbar",
          ".comparison",
          ".compare-toolbar",
          ".comparison-quotes",
          ".galaxy-scope",
          ".depth-lab",
          ".measure-output",
          ".news-note",
          "header",
          ".tabs",
          ".instrument",
        ]) {
          const e = document.querySelector(s);
          if (!e || e.clientWidth === 0) continue;
          if (e.scrollWidth - e.clientWidth > 2)
            report[s] = e.scrollWidth - e.clientWidth;
          if (s === ".ticket" && e.scrollHeight > e.clientHeight + 2)
            report["ticket height"] = e.scrollHeight - e.clientHeight;
        }
        if (document.documentElement.scrollWidth > innerWidth)
          report.page = document.documentElement.scrollWidth - innerWidth;
        return report;
      });
      console.log(w, name, faults);
      if (Object.keys(faults).length) errors.push({ name, w, faults });
    };
    await p.goto((process.env.URL || "http://localhost:4173/") + "?feed=sim");
    await p.locator(".trade").waitFor();
    await p.locator(".boot").waitFor({ state: "hidden" });
    await p.evaluate(() => document.fonts.ready);
    await snap("terminal");
    const parts = await p.evaluate(() => [
      [...document.querySelectorAll(".side-price")].map((n) =>
        n.textContent.replace("$", ""),
      ),
      [
        ...document.querySelectorAll(
          ".levels .bookline:first-child span:first-of-type",
        ),
      ].map((n) => n.textContent),
    ]);
    assert.deepEqual(parts[0], parts[1]);
    if (w >= 960) await click(".benchmarks button:nth-child(2)");
    else await click(".compare-trigger");
    await snap("compare", 760);
    const bench = p.getByLabel("Benchmark", { exact: true });
    assert.equal(await bench.inputValue(), "MEME");
    await bench.selectOption("DEFI");
    await p.getByLabel("Peer coin").selectOption("SOL");
    await click(".compare-toolbar .compact-tabs button:first-child");
    await p.getByLabel("Inspect returns").fill("0");
    assert(
      (await p.locator(".comparison-quotes strong").allTextContents()).every(
        (t) => t === "0.00%",
      ),
    );
    await p.getByLabel("Inspect returns").fill("90");
    await snap("comparison-inspect", 650);
    await click('[title="Close comparison"]');
    await click('[title="Measure closes"]');
    const measure = p.locator(".measure-surface"),
      box = await measure.boundingBox();
    await measure.click({
      position: { x: box.width * 0.14, y: box.height * 0.6 },
    });
    await measure.click({
      position: { x: box.width * 0.68, y: box.height * 0.36 },
    });
    await p.locator(".measure-output").waitFor();
    await snap("measure");
    await click('[title="Close measurement"]');
    if (w < 1100) await p.getByLabel("Candle interval").selectOption("5");
    await click(".news-point");
    await snap("report");
    await click(".news-note > button");
    assert(await p.locator(".trade").isDisabled());
    assert.equal(await p.locator(".playbar input").inputValue(), "2395");
    await click(".replay");
    await click(".depth-btn");
    await click('[title="Expand depth"]');
    await click(".depth-bar button:first-child");
    await click(".depth-lab canvas");
    await p.locator('.depth-lab [title="Clear selection"]').waitFor();
    const earlier = p.locator('[title="Earlier snapshot"]');
    if (await earlier.isDisabled()) await click('[title="Later snapshot"]');
    await earlier.click();
    const timestamp = p.locator(".depth-lab .depth-inspect time");
    const locked = await timestamp.textContent();
    await snap("depth-probe", 1750);
    assert.equal(await timestamp.textContent(), locked);
    await key("Escape");
    await p.locator(".depth-lab").waitFor({ state: "hidden" });
    await click("nav button:nth-child(2)");
    await p.locator(".galaxy-sector").first().waitFor();
    await snap("galaxy", 950);
    await click('[aria-label^="Explore Solana "]');
    await snap("sector", 980);
    await click('[aria-label^="Fly to SOL "]');
    await snap("flight", 1100);
    await click(".galaxy .stock-info button");
    assert.equal(
      (await p.locator(".instrument b").textContent()).trim(),
      "SOL/USDT",
    );
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
