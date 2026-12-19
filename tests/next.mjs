import { gallery } from "./gallery.mjs";
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
const root = "captures/" + (process.argv[2] || "next");
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const width of (process.env.WIDTHS || "1440,390,960,320")
    .split(",")
    .map(Number)) {
    const height = width === 1440 ? 920 : width < 680 ? 844 : 768;
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 680,
    });
    p.setDefaultTimeout(35000);
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(e.message);
    });
    const snap = async (name, delay = 430) => {
      await p.mouse.move(0, 0);
      await p.waitForTimeout(delay);
      const path = root + "/" + width + "-" + name + ".png";
      await p.screenshot({
        path,
        fullPage: width < 960 && !(await p.locator("dialog").count()),
      });
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (overflow > 0)
        errors.push(width + " " + name + " overflow " + overflow);
      console.log(width, name);
      if (
        process.env.GALLERY &&
        width === 1440 &&
        ["exits", "protected", "atlas", "atlas-focus"].includes(name)
      )
        gallery(name, path);
    };
    const click = (s) => p.locator(s).first().click();
    await p.goto((process.env.URL || "http://localhost:4173/") + "?feed=sim");
    await p.locator(".trade").waitFor();
    await p.locator(".boot").waitFor({ state: "hidden" });
    await snap("terminal");
    if (width < 680) {
      await p.locator(".panel0").scrollIntoViewIfNeeded();
      await click(".mobile-nav button:nth-child(3)");
      await p.waitForTimeout(820);
      assert(
        await p
          .locator(".trade")
          .evaluate(
            (el) => el.getBoundingClientRect().bottom < innerHeight - 60,
          ),
      );
    }
    await click(".exit-btn");
    await p.getByLabel("Exit quantity").fill("10");
    await snap("exits");
    await click(".exit-form [type=submit]");
    await p
      .getByText("Linked exit", { exact: true })
      .waitFor({ state: "attached" });
    await snap("protected", 900);
    await click(".orders tbody td:last-child button");
    await p.getByText("No open orders").waitFor();
    await click(".exit-btn");
    await p.getByLabel("Exit quantity").fill("10");
    await click(".exit-form [type=submit]");
    await click(".crash");
    await click(".tabs button:nth-child(3)");
    assert.equal(
      await p
        .locator(".orders tbody tr:first-child td:nth-child(4)")
        .textContent(),
      "Stop",
    );
    await click(".crash");
    if (!process.env.EXITS_ONLY) {
      await click("nav button:nth-child(6)");
      await p.locator(".earth canvas").waitFor();
      await snap("atlas", 1200);
      await click('[data-event="2395"]');
      await snap("atlas-focus", 1260);
      assert.equal(await p.locator(".dateline b").innerText(), "Dubai");
      await click('[aria-label="Older report"]');
      assert.equal(await p.locator(".dateline b").innerText(), "Taipei");
      await click('[aria-label="Newer report"]');
      await click('[title="Zoom globe in"]');
      await click('[title="Center report"]');
      await click(".event-replay");
      assert.equal(await p.locator(".playbar input").inputValue(), "2395");
      assert.match(await p.locator(".instrument b").textContent(), /DOGE/);
      await click(".replay");
      await click("nav button:nth-child(5)");
      const [download] = await Promise.all([
        p.waitForEvent("download"),
        click(".export-csv"),
      ]);
      const data = readFileSync(await download.path(), "utf8");
      assert.match(data, /Stop,Filled,10/);
      assert.match(data, /Linked exit,Canceled,10/);
      assert.match(download.suggestedFilename(), /^pulsar-paper-.*csv$/);
      console.log(width, "CSV passed");
    }
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
