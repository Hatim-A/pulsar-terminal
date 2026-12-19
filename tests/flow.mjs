import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const root = "captures/" + (process.argv[2] || "flow");
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const width of (process.env.WIDTHS || "1440,390,320,960")
    .split(",")
    .map(Number)) {
    const phone = width < 960;
    const p = await browser.newPage({
      viewport: { width, height: phone ? 844 : width === 1440 ? 920 : 720 },
      hasTouch: phone,
      reducedMotion: phone ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(35000);
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e.message);
    });
    const click = (s) => p.locator(s).first().click();

    const snap = async (name) => {
      await p.mouse.move(0, 0);
      await p.waitForTimeout(name === "receipt" ? 700 : 340);
      await p.screenshot({ path: root + "/" + width + "-" + name + ".png" });
      const faults = await p.evaluate(() => {
        const issues = [];
        for (const node of document.querySelectorAll(
          ".flow-header,.flow-options,.flow-stats,.flow-book,.flow-tape,.flow-field,.receipt,.receipt-actions,.receipt-levels,.toast,.ticket",
        )) {
          if (node.scrollWidth > node.clientWidth + 2 && node.clientWidth)
            issues.push([
              node.className,
              "width",
              node.scrollWidth - node.clientWidth,
            ]);
          if (
            node.matches(".flow-header,.flow-options,.ticket") &&
            node.scrollHeight > node.clientHeight + 2
          )
            issues.push([
              node.className,
              "height",
              node.scrollHeight - node.clientHeight,
            ]);
        }
        if (document.documentElement.scrollWidth > innerWidth)
          issues.push("window");
        return issues;
      });
      console.log(width, name, faults);
      if (faults.length) errors.push({ width, name, faults });
    };
    await p.goto((process.env.URL || "http://localhost:4173/") + "?feed=sim");
    await p.locator(".trade").waitFor();
    await p.locator(".boot").waitFor({ state: "hidden" });
    await p.evaluate(() => document.fonts.ready);
    const tick = () => p.locator(".playbar input").inputValue();
    const field = p.locator(".flow-field canvas");
    const current = () => field.getAttribute("aria-valuenow");
    if (!phone) {
      await click('[title="Indicators"]');
      const vp = p.getByLabel("Volume profile", { exact: true });
      assert(await vp.isChecked());
      await vp.uncheck();
      assert(await p.locator(".profile-caption").isHidden());
      await vp.check();
      await p.keyboard.press("Escape");
      if (width >= 1300) await p.locator(".profile-caption").waitFor();
    }
    await click(".flow-launch");
    await field.waitFor();
    await snap("flow");
    await click(".flow-windows button:last-child");
    await click('[title="Liquidity"]');
    assert.equal(await p.locator(".thermal").count(), 0);
    await click('[title="Liquidity"]');
    const box = await field.boundingBox();
    const where = {
      position: {
        x: Math.round(box.width * 0.32),
        y: Math.round(box.height * 0.45),
      },
    };
    if (phone) await field.tap(where);
    else await field.click(where);
    assert.equal(
      await p.locator(".flow-follow").getAttribute("aria-pressed"),
      "true",
    );
    const pinned = await current();
    await snap("pinned");
    await p.waitForTimeout(1100);
    assert.equal(await current(), pinned);
    await field.press("ArrowLeft");
    const t = await current();
    assert.equal(+t, +pinned - 1);
    await click(".flow-replay");
    assert.equal(await tick(), t);
    assert(await p.locator(".flow-buttons button").first().isDisabled());
    await p.locator(".playbar input").fill("0");
    assert.equal(await current(), "0");
    assert.equal(await p.locator(".flow-scroll button").count(), 1);
    await snap("open");
    await click(".replay");
    await p.getByLabel("Flow symbol").selectOption("BTC");
    await click(".flow-follow");
    const bid = await p
      .locator(".flow-buttons button:first-child b")
      .innerText();
    await click(".flow-buttons button:first-child");
    assert.equal(
      await p.getByLabel("Limit price", { exact: true }).inputValue(),
      bid.replaceAll(",", ""),
    );
    await p.getByLabel("Limit price", { exact: true }).fill("100.15");
    assert(await p.locator(".trade").isDisabled());
    await p.keyboard.press("Shift+Enter");
    await p
      .getByText("Enter a valid limit price", { exact: true })
      .last()
      .waitFor();
    assert.match(
      await p.locator(".tabs button:nth-child(2)").textContent(),
      /0$/,
    );
    await p.getByLabel("Order type").selectOption("Market");
    await p.getByLabel("Quantity", { exact: true }).fill("0.7");
    await click(".trade");
    const fillLink = p.locator(".fill-link");
    await fillLink.waitFor({ timeout: 8000 });
    await fillLink.focus();
    const toast = await p.locator(".toast").boundingBox();
    assert(toast.x >= 0 && toast.x + toast.width <= width + 1);
    assert(await p.locator(".trade").isDisabled());
    assert.equal(
      await p.locator(".trade").innerText(),
      "Insufficient buying power",
    );
    await snap("filled");
    // Keyboard users must be able to inspect the receipt beyond its 5.2 s timeout.
    if (!phone) await p.waitForTimeout(5500);
    assert(await fillLink.isVisible());
    await fillLink.click();
    const receipt = p.locator(".receipt");
    await receipt.waitFor();
    await snap("receipt");
    assert((await p.locator(".fill-trace svg").boundingBox()).width > 240);
    const fillTick = await receipt.getAttribute("data-tick");
    const legs = await p
      .locator(".receipt-leg")
      .evaluateAll((els) =>
        els.map((n) => [Number(n.dataset.qty), Number(n.dataset.price)]),
      );
    assert.equal(
      legs.reduce((sum, [take]) => sum + take, 0),
      70000,
    );
    assert.equal(
      legs.reduce((sum, [take, price]) => sum + take * price, 0),
      Number(await receipt.getAttribute("data-value")),
    );
    await click(".receipt-actions button:first-child");
    assert.equal(await tick(), fillTick);
    assert.equal(await p.getByLabel("Flow symbol").inputValue(), "BTC");
    await snap("flow-replay");
    await click(".replay");
    await p.keyboard.press("5");
    await click(".ledger-items button");
    assert.equal(await receipt.getAttribute("data-tick"), fillTick);
    await click(".receipt-actions button:last-child");
    await click(".tabs button:nth-child(3)");
    await snap("history");
    await click(".open-fill");
    assert.equal(await receipt.getAttribute("data-tick"), fillTick);
    await p.keyboard.press("Escape");
    await p.keyboard.press("Control+k");
    await p.locator(".finder input").fill("last fill");
    await p.keyboard.press("Enter");
    assert.equal(await receipt.getAttribute("data-tick"), fillTick);
    await p.keyboard.press("Escape");
    await p.keyboard.press("7");
    await field.waitFor();
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
