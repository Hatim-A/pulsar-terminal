import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const root = "captures/" + (process.argv[2] || "orbit");
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const errors = [];
  const p = await browser.newPage({ viewport: { width: 1440, height: 920 } });
  p.on("pageerror", (err) => {
    console.log(err);
    errors.push(err.message);
  });
  p.setDefaultTimeout(24000);
  await p.goto(process.env.URL || "http://localhost:4173/");
  await p.locator(".trade").waitFor();
  await p.locator(".boot").waitFor({ state: "hidden" });
  await p.evaluate(() => document.fonts.ready);
  const click = (selector) => p.locator(selector).first().click();
  async function snap(name, delay = 360) {
    await p.mouse.move(1, 1);
    await p.waitForTimeout(delay);
    await p.screenshot({ path: root + "/" + name + ".png" });
    const overflow = await p.evaluate(() => {
      const issue = {};
      for (const selector of [
        "header",
        "footer",
        ".ticket",
        ".instrument",
        ".toolbar",
        ".tabs",
        ".watch",
        ".rail",
        "nav",
        ".tablewrap",
      ]) {
        const node = document.querySelector(selector);
        if (!node) continue;
        if (node.scrollWidth > node.clientWidth + 2 && node.clientWidth)
          issue[selector] = node.scrollWidth - node.clientWidth;
      }
      if (document.documentElement.scrollWidth > innerWidth)
        issue.page = document.documentElement.scrollWidth - innerWidth;
      const ticket = document.querySelector(".ticket");
      if (ticket && ticket.scrollHeight > ticket.clientHeight + 2)
        issue["ticket height"] = ticket.scrollHeight - ticket.clientHeight;
      return issue;
    });
    console.log(name, JSON.stringify(overflow));
    if (Object.keys(overflow).length) errors.push([name, overflow]);
  }
  for (const val of (
    process.env.WIDTHS || "1440,1280,390,960,320,1600,1024,1366,768"
  ).split(",")) {
    const w = +val;
    await p.setViewportSize({
      width: w,
      height:
        w === 1440
          ? 920
          : w === 1280
            ? 720
            : w === 1600
              ? 1000
              : w < 960
                ? 844
                : 768,
    });
    await snap(val);
  }
  if (!process.env.BASIC) {
    await p.setViewportSize({ width: 1440, height: 920 });
    await p.keyboard.press("f");
    assert(await p.locator(".desk.focus .panel0").isHidden());
    await snap("trading-focus");
    const output = p.waitForEvent("download");
    await click('[title="Save chart as PNG"]');
    const exportFile = await output;
    assert(exportFile.suggestedFilename().includes("NVDA-1m"));
    await exportFile.saveAs(root + "/chart.png");
    await click('[title="Focus mode (F)"]');
    assert(await p.locator(".panel0").isVisible());
    await click(".presets button:last-child");
    const input = p.locator("input[aria-label=Quantity]");
    assert(+(await input.inputValue()) > 400);
    await click(".seg button:last-child");
    await click(".presets button:nth-child(3)");
    assert.equal(await input.inputValue(), "25");
    await p.selectOption("select", "Limit");
    await snap("limit");
    await p.selectOption("select", "Market");
    await click(".seg button:first-child");
    await click(".mask-button");
    assert((await p.locator(".eq-gain").textContent()).includes("••••"));
    await click(".mask-button");
    await click(".equity-info");
    await snap("equity");
    await click(".breadth-link");
    await snap("breadth", 960);
    await click('[title="Switch theme"]');
    await snap("themes");
    await click("[data-look=Glacier]");
    await p.keyboard.press("Escape");
    assert.equal(
      await p.evaluate(() => document.documentElement.dataset.theme),
      "Glacier",
    );
    await click("nav button:first-child");
    await snap("blue");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
