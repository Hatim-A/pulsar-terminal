import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const root = "captures/" + (process.argv[2] || "updated");
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  page.setDefaultTimeout(35000);
  await page.goto(process.env.URL || "http://localhost:4173/");
  const widths = (process.env.WIDTHS || "1440,390,1024,320")
    .split(",")
    .map(Number);
  const click = (selector) => page.locator(selector).first().click();
  const menu = (name) =>
    page.locator("nav").getByText(name, { exact: true }).click();
  for (const width of widths) {
    const height = width === 1440 ? 920 : width < 680 ? 844 : 768;
    await page.setViewportSize({ width, height });
    const snap = async (name, delay = 600) => {
      await page.mouse.move(1, 1);
      await page.waitForTimeout(delay);
      await page.screenshot({
        path: root + "/" + width + "-" + name + ".png",
        fullPage: width <= 959 && name !== "boot",
      });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (overflow > 0)
        errors.push(width + " " + name + " overflow " + overflow);
      console.log(width, name);
    };
    if (await page.locator(".boot").count()) await snap("boot", 100);
    await page.locator(".boot").waitFor({ state: "hidden" });
    await menu("Terminal");
    await snap("terminal");
    await click(".ribbon");
    assert.equal(await page.locator(".ticket select").inputValue(), "Limit");
    await snap("limit");
    await page.locator(".ticket select").selectOption("Market");
    await menu("Radar");
    await snap("radar", 940);
    await click(".rank-list .compact-tabs button:nth-child(2)");
    assert.equal(await page.locator(".rank-scroll .down").count(), 0);
    await click(".rank-list .compact-tabs button:nth-child(3)");
    assert.equal(await page.locator(".rank-scroll .up").count(), 0);
    await click(".rank-list .compact-tabs button:first-child");
    await page
      .getByRole("button", { name: "Inspect SOL", exact: true })
      .click();
    await page.getByText("Trade SOL", { exact: true }).waitFor();
    await click(".sector-list button:last-child");
    await click(".scanner .compact-tabs button:first-child");
    await snap("radar-filter");
    const selected = await page.locator(".target-id strong").innerText();
    await click(".radar-body .enter-market");
    assert.equal(
      (await page.locator(".instrument b").textContent()).trim(),
      selected + "/USDT",
    );
    await page.keyboard.press("Control+k");
    await page.locator(".finder input:focus").fill("DOGE");
    assert.match(
      await page.locator(".results .highlight").innerText(),
      /DOGE.*Dogecoin/s,
    );
    await page.keyboard.press("Enter");
    await page.locator(".dialog").waitFor({ state: "hidden" });
    assert.equal(
      (await page.locator(".instrument b").textContent()).trim(),
      "DOGE/USDT",
    );
    {
      await menu("Portfolio");
      await snap("performance", 970);
      await click(".equity-bar .compact-tabs button:last-child");
      await page.getByText("Total profit & loss").waitFor();
      await click(".performance .compact-tabs button:first-child");
      await click(".allocation-list button:nth-child(2)");
      await snap("allocation");
      await click(".replay");
      await page.locator(".playbar input").fill("0");
      await snap("empty");
      assert.equal(
        await page.locator(".performance-table tbody tr").count(),
        0,
      );
      await click(".replay");
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
