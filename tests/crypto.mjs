import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const root = "captures/" + (process.argv[2] || "crypto");
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const w of (process.env.WIDTHS || "1440,390,320,960")
    .split(",")
    .map(Number)) {
    const mobile = w < 960;
    const p = await browser.newPage({
      viewport: { width: w, height: w === 1440 ? 920 : mobile ? 844 : 720 },
      hasTouch: mobile,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(28000);
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    const click = (s) => p.locator(s).first().click();
    const snap = async (name, delay = 280) => {
      await p.mouse.move(0, 0);
      await p.waitForTimeout(delay);
      const spill = await p.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll(
          ".instrument,.quote,.ticket,.ticket .field,.toolbar,.watch>button,.spread,.watch,.depth-inspect,.receipt,.receipt-leg,.orders,.positions,.trade,.flow-header,.flow-symbol,.flow-tape-row:first-child,.flow-buttons button,.flow-stats,.flow-quote,.map-bottom,.stock-info,.galaxy .map-top,.quote-unit,.bookline,.legend,.exit-form,.exit-levels,.active-alert,.receipt-totals,.receipt-title,.holdings tr,.receipt-lines",
        )) {
          if (el.clientWidth && el.scrollWidth > el.clientWidth + 2)
            out.push(el.className + ":" + (el.scrollWidth - el.clientWidth));
        }
        if (document.documentElement.scrollWidth > innerWidth) out.push("page");
        return [...new Set(out)];
      });
      console.log(w, name, JSON.stringify(spill));
      if (spill.length) errors.push([w, name, spill]);
      await p.screenshot({
        path: root + "/" + w + "-" + name + ".png",
        fullPage: mobile && !(await p.locator("dialog").count()),
      });
    };
    await p.goto((process.env.URL || "http://localhost:4173/") + "?feed=sim");
    await p.locator(".trade").waitFor();
    await p.locator(".boot").waitFor({ state: "hidden" });
    await p.evaluate(() => document.fonts.ready);
    const select = async (id) => {
      await p.keyboard.press("Control+k");
      await p.locator(".finder input:focus").fill(id);
      await p.keyboard.press("Enter");
      await p.locator(".dialog").waitFor({ state: "hidden" });
      assert.equal(
        (await p.locator(".instrument b").textContent()).replaceAll(" ", ""),
        id + "/USDT",
      );
    };
    await snap("doge");
    await click(".meme-tab");
    assert.equal(await p.locator(".watch>button").count(), 10);
    await click(".watch-tab:first-child");
    assert.equal(await p.locator(".watch>button").count(), 8);
    await select("BTC");
    await snap("btc");
    const amount = p.getByLabel("Quantity", { exact: true });
    assert.equal(await amount.inputValue(), "0.01");
    await amount.fill("0.000001");
    assert(await p.locator(".trade").isDisabled());
    await amount.fill("0.001");
    await click(".trade");
    await click(".fill-link");
    assert.match(
      await p.locator(".receipt-title h3").textContent(),
      /0.001 BTC/,
    );
    await p.keyboard.press("Escape");
    await select("PEPE");
    await snap("pepe");
    assert.match(
      await p.locator(".quote strong").textContent(),
      /^\$0\.\d{10}$/,
    );
    await click(".bookline.num");
    assert.match(
      await p.getByLabel("Limit price", { exact: true }).inputValue(),
      /^0\.\d{10}$/,
    );
    await snap("pepe-limit");
    await p.getByLabel("Order type").selectOption("Market");
    await click(".seg button:first-child");
    await amount.fill("50000000");
    await click(".trade");
    await click(".fill-link");
    await snap("pepe-receipt");
    assert.match(
      await p.locator(".receipt-title h3").textContent(),
      /50,000,000 PEPE/,
    );
    await click(".receipt-actions button:first-child");
    await p.locator(".flow-field canvas").waitFor();
    await snap("pepe-flow");
    await click(".replay");
    await click(".flow-enter");
    await click(".exit-btn");
    await snap("pepe-exits");
    await p.keyboard.press("Escape");
    await click('[title="Alerts"]');
    await snap("pepe-alert");
    await p.keyboard.press("Escape");
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
