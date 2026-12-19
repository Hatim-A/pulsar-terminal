import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 920 } });
  p.setDefaultTimeout(35000);
  p.on("pageerror", console.error);
  await p.goto((process.env.URL || "http://localhost:4173/") + "?feed=sim");
  await p.locator(".trade").waitFor();
  await p.evaluate(() => document.fonts.ready);
  await p.locator(".boot").waitFor({ state: "hidden" });
  await p.screenshot({ path: "captures/core.png" });
  await p.locator(".trade").click();
  assert.equal(
    await p.locator("tbody tr").first().locator("td").nth(1).textContent(),
    "41.0K",
  );
  await p.selectOption(".ticket select", "Limit");
  await p.getByLabel("Limit price", { exact: true }).fill("0.10");
  await p.locator(".trade").click();
  await p.getByText("Cancel", { exact: true }).click();
  await p.getByText("History", { exact: true }).click();
  await p.getByText("Canceled", { exact: true }).waitFor();
  console.log("Core flow passed");
} finally {
  await browser.close();
}
