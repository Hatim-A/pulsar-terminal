import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const output = "captures/" + (process.argv[2] || "flight");
mkdirSync(output, { recursive: true });
const errors = [];
for (const fallback of [false, true]) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: [fallback ? "--disable-webgl" : "--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 920 },
      reducedMotion: fallback ? "reduce" : "no-preference",
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 500));
    });
    const click = (s) => p.locator(s).first().click();
    const shot = async (name) => {
      await p.mouse.move(0, 0);
      await p.waitForTimeout(fallback ? 150 : 1150);
      await p.screenshot({
        path: output + "/" + (fallback ? "flat-" : "gl-") + name + ".png",
        fullPage: true,
      });
      const overflows = await p.evaluate(() => {
        // The glass panels have decorative connector lines extending beyond
        // their edges. Check the text and controls in the panels separately.
        const nodes = [
          ...document.querySelectorAll(
            ".galaxy .map-top, .galaxy .stock-info, .galaxy .map-bottom, .flight-panel button, .flight-caption",
          ),
        ];
        const issues = nodes
          .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
          .map((n) => [
            n.className,
            n.textContent,
            n.scrollWidth - n.clientWidth,
          ]);
        if (document.documentElement.scrollWidth > innerWidth)
          issues.push(["viewport"]);
        return issues;
      });
      assert.deepEqual(overflows, []);
      console.log(fallback ? "2D" : "3D", name);
    };
    await p.goto((process.env.URL || "http://localhost:4173/") + "?feed=sim");
    await p.locator(".trade").waitFor();
    await p.locator(".boot").waitFor({ state: "hidden" });
    await p.keyboard.press("2");
    await p
      .locator(
        fallback ? ".constellation.fallback" : ".constellation:not(.fallback)",
      )
      .waitFor();
    assert.equal(await p.locator(".star").count(), 37);
    assert.equal(await p.locator(".galaxy-sector").count(), 6);
    const id = () => p.getByLabel("Fly to coin", { exact: true }).inputValue();
    await shot("system");
    await click('[aria-label^="Fly to BTC "]');
    await shot("btc");
    await click(".flight-windows button:first-of-type");
    assert.equal(await p.getByLabel("Galaxy return window").inputValue(), "5");
    const peer = await p
      .locator(".flight-peers button:first-of-type>span:not(.logo)")
      .innerText();
    await click(".flight-peers button");
    assert.equal(await id(), peer);
    await p.getByLabel("Galaxy return window").selectOption("30");
    await click(".tour");
    assert.equal(await p.locator(".tour").getAttribute("aria-pressed"), "true");
    const first = await id();
    await shot("tour");
    if (!fallback) {
      await p.waitForFunction(
        (prev) =>
          document.querySelector('[aria-label="Fly to coin"]').value !== prev,
        first,
      );
      assert.notEqual(await id(), first);
    }
    await p.keyboard.press("Escape");
    assert.equal(await id(), "");
    assert.equal(
      await p.locator(".tour").getAttribute("aria-pressed"),
      "false",
    );
    for (const width of [390, 320]) {
      await p.setViewportSize({ width, height: 844 });
      await shot(width + "-overview");
      await p.getByLabel("Fly to coin", { exact: true }).selectOption("PEPE");
      await shot(width + "-pepe");
      assert.equal(await id(), "PEPE");
      await click(".galaxy-reset");
    }
    await click('[aria-label^="Explore Memecoins "]');
    await shot("memes");
    await click(".galaxy .stock-info button");
    assert.match(await p.locator(".instrument b").textContent(), /DOGE\/USDT/);
  } finally {
    await browser.close();
  }
}
assert.deepEqual(errors, []);
