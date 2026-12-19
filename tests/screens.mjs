import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const root = "captures/" + (process.argv[2] || "review");
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const [type, width, height] of [
    ["desktop", 1440, 920],
    ["mobile", 390, 844],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: type === "mobile",
    });
    p.setDefaultTimeout(35000);
    p.on("pageerror", (e) => {
      errors.push(e);
      console.error(e);
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.error(m.text().slice(0, 300));
    });
    const snap = async (name, wait = 220) => {
      if (name !== "boot") await p.mouse.move(0, 0);
      await p.waitForTimeout(wait);
      await p.screenshot({
        path: root + "/" + type + "-" + name + ".png",
        fullPage: type === "mobile" && !(await p.locator("dialog").count()),
      });
      const excess = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      console.log(
        type,
        name,
        excess > 0 ? "horizontal overflow " + excess : "",
      );
    };
    const click = (selector) => p.locator(selector).first().click();
    const title = (name) => click('[title="' + name + '"]');
    const esc = () => p.keyboard.press("Escape");
    // Capture the intro at the same point even on a busy software renderer.
    const origin = new Date("2025-09-16T13:30:00Z");
    await p.clock.install({ time: origin });
    await p.clock.pauseAt(new Date(+origin + 60000));
    await p.goto((process.env.URL || "http://localhost:4173/") + "?feed=sim");
    await p.locator(".trade").waitFor();
    await p.evaluate(() => document.fonts.ready);
    await p.clock.runFor(860);
    assert(await p.locator(".boot").isVisible());
    await snap("boot", 0);
    await p.clock.resume();
    await p.keyboard.press("Escape");
    await p.locator(".boot").waitFor({ state: "hidden" });
    await snap("terminal", 300);

    if (type === "desktop") {
      for (const [w, h] of [
        [1280, 720],
        [1024, 768],
        [1366, 768],
      ]) {
        await p.setViewportSize({ width: w, height: h });
        await snap(w);
      }
      await p.setViewportSize({ width, height });
      await click(".layoutBtn");
      await snap("layout");
      await p.getByText("Cancel", { exact: true }).click();
    }
    await click(".depth-btn");
    await snap("depth");
    await click(".depth-btn");
    await click(".instrument button");
    await snap("symbols");
    await esc();
    await title("Expand chart");
    await snap("chart");
    await esc();
    await p.keyboard.press("Control+k");
    await snap("command");
    await esc();
    for (const name of ["Alerts", "Account", "Settings"]) {
      await title(name);
      await snap(name);
      if (name === "Settings") {
        for (const theme of ["Solar", "Glacier", "Pulsar"]) {
          await p.getByText(theme, { exact: true }).last().click();
          await esc();
          await snap(theme);
          if (theme !== "Pulsar") await title("Settings");
        }
      } else await esc();
    }
    await click(".headline");
    await snap("news");
    await esc();
    await title("Replay");
    await p.locator(".playbar input").fill("2050");
    await snap("replay");
    assert(await p.locator(".trade").isDisabled());
    await title("Replay");
    await click("nav button:nth-child(7)");
    await p.locator(".flow-field canvas").waitFor();
    await snap("flow", 500);
    await click("nav button:nth-child(2)");
    await p.locator(".star").first().waitFor();
    await p
      .locator(".universe div canvas")
      .waitFor({ timeout: 9500 })
      .catch(() => console.log("fallback"));
    await snap("galaxy", 1100);
    await click('[aria-label^="Fly to DOGE "]');
    await snap("focus", 1300);
    await click("nav button:nth-child(3)");
    await snap("heatmap", 500);
    for (const text of ["Market cap", "Daily move"]) {
      await p.getByText(text, { exact: true }).last().click();
      await snap(text.replace(" ", ""), 650);
    }
    await click(".stock-info button");
    await title("Market crash");
    await snap("crash", 430);
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
