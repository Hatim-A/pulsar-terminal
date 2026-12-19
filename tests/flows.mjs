import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(35000);
  p.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  const click = (s) => p.locator(s).first().click(),
    key = (k) => p.keyboard.press(k);
  await p.goto((process.env.URL || "http://localhost:4173/") + "?feed=sim");
  await p.locator(".trade").waitFor();
  await p.locator(".boot").waitFor({ state: "hidden" });
  await key("Control+k");
  await p.locator(".finder input:focus").waitFor();
  await p.keyboard.type("btc");
  await key("Enter");
  assert.equal(
    await p
      .locator(".instrument b")
      .textContent()
      .then((t) => t.trim()),
    "BTC/USDT",
  );
  await key("s");
  await p.locator(".ticket input").fill("0.005");
  await key("Shift+Enter");
  const qty = () =>
    p
      .locator("tbody tr")
      .filter({ hasText: "BTC" })
      .locator("td")
      .nth(1)
      .textContent();
  assert.equal(await qty(), "0.07");
  await click(".replay");
  await click(".news-pins button");
  assert.equal(await p.locator(".playbar input").inputValue(), "182");
  await p.locator(".playbar input").fill("0");
  assert.equal(await p.locator("tbody tr").count(), 0);
  await p.locator(".playbar input").fill("1800");
  assert.equal(await qty(), "0.075");
  await click(".replay");
  assert.equal(await qty(), "0.07");
  console.log("Symbol search, shortcut sale and historical account passed");
  await click('[title="Trend line"]');
  const rect = await p.locator(".chart-inner canvas").first().boundingBox();
  await p.mouse.click(rect.x + 75, rect.y + 75);
  await p.getByText("Choose second point").waitFor();
  await p.mouse.click(rect.x + 250, rect.y + 126);
  await p.getByText("Choose second point").waitFor({ state: "hidden" });
  await click('[title="Clear drawings"]');
  await click('[title="Toggle chart type"]');
  await p.getByText("Indicators").click();
  await p.getByText("VWAP", { exact: true }).click();
  await key("Escape");
  await p.locator(".legend").getByText(/VWAP/).waitFor();
  console.log("Drawing and indicators passed");
  await click(".layoutBtn");
  const bounds = await p.locator(".divider.vertical").first().boundingBox();
  const width = async () => (await p.locator(".panel0").boundingBox()).width;
  const before = await width();
  await p.mouse.move(bounds.x + 2, bounds.y + 100);
  await p.mouse.down();
  await p.mouse.move(bounds.x + 57, bounds.y + 100, { steps: 4 });
  await p.mouse.up();
  await p.locator(".panel0 .grab").dragTo(p.locator(".panel2 .grab"));
  await p.getByText("Save layout").click();
  await p.reload();
  await p.locator(".panel0").waitFor();
  assert((await p.locator(".panel0").boundingBox()).x > 900);
  assert((await p.locator(".panel2").boundingBox()).width > before + 25);
  console.log("Drag, resize and save passed");
  await click('[title="Alerts"]');
  await p.locator("dialog input").fill("0.186");
  await p.getByText("Create alert").click();
  await key("Escape");
  await click(".crash");
  await click('[title="Alerts"]');
  await p.getByText("DOGE reached $0.18600", { exact: true }).first().waitFor();
  await key("Escape");
  await click(".crash");
  for (const width of [320, 375, 768, 960, 1024, 1280, 1920]) {
    await p.setViewportSize({ width, height: 800 });
    await p.waitForTimeout(100);
    const issue = await p.evaluate(() => ({
      page: document.documentElement.scrollWidth - innerWidth,
      ticket:
        document.querySelector(".ticket").scrollHeight -
        document.querySelector(".ticket").clientHeight,
    }));
    console.log(width, issue);
    assert.deepEqual(issue, { page: 0, ticket: 0 });
    if (width === 375)
      await p.screenshot({ path: "captures/small.png", fullPage: true });
  }
  await key("3");
  await click(".heat-window button:first-child");
  await p.getByText("5m move", { exact: true }).click();
  assert.equal(await p.locator(".ordered button").count(), 37);
  // These two views load on first use. Wait for the panel before counting its content.
  await key("4");
  await p.locator(".rank-list").waitFor();
  assert.equal(await p.locator(".blip").count(), 37);
  assert.equal(await p.locator(".scan").isVisible(), false);
  await key("5");
  await p.locator(".performance-table").waitFor();
  assert.equal(await p.locator(".performance-table tbody tr").count(), 3);
  await key("r");
  await p.locator(".playbar input").fill("1100");
  assert.equal(await p.locator(".performance-table tbody tr").count(), 1);
  await click(".replay");
  assert.equal(await p.locator(".performance-table tbody tr").count(), 3);
  console.log("Heatmap windows, Radar, Portfolio and news jump passed");
  assert.deepEqual(errors, []);
  console.log("Alerts, crash and reduced motion flow passed");
} finally {
  await browser.close();
}
