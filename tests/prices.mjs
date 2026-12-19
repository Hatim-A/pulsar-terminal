import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const root = "captures/" + (process.argv[2] || "prices");
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const width of (process.env.WIDTHS || "1440,390,320,1024")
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
    const title = (t) => click('[title="' + t + '"]');
    const snap = async (name) => {
      await p.mouse.move(0, 0);
      await p.waitForTimeout(340);
      await p.screenshot({ path: root + "/" + width + "-" + name + ".png" });
      const faults = await p.evaluate(() => {
        const issues = [];
        for (const node of document.querySelectorAll(
          ".tools,.price-card,.picked-actions,.alerts,.alert-inputs,.active-alert,.ticket,.alert-presets,.pick-line,.alert-preview",
        )) {
          if (node.scrollWidth > node.clientWidth + 2 && node.clientWidth)
            issues.push([
              node.className,
              "width",
              node.scrollWidth - node.clientWidth,
            ]);
          if (
            node.matches(".tools,.ticket") &&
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
    const shares = () =>
      p
        .locator("tbody tr")
        .filter({ hasText: "DOGE" })
        .locator("td")
        .nth(1)
        .textContent();
    const before = await shares();
    await title("Pick a price");
    const plane = p.locator(".price-surface");
    const box = await plane.boundingBox();
    const position = { x: box.width * 0.42, y: box.height * 0.36 };
    if (phone) await plane.tap({ position });
    else await plane.click({ position });
    const level = async () =>
      Number(
        (await p.locator(".picked-level strong").textContent()).replace(
          "$",
          "",
        ),
      );
    const price = await level();
    await title("One tick higher");
    assert.equal(await level(), +(price + 0.00001).toFixed(5));
    await snap("price-actions");
    await title("Prepare buy limit");
    assert.equal(
      await p.getByLabel("Limit price", { exact: true }).inputValue(),
      (price + 0.00001).toFixed(5),
    );
    assert.equal(await shares(), before);
    assert.equal(await p.locator(".ticket select").inputValue(), "Limit");
    await snap("draft");
    if (phone) {
      await title("Pick a price");
      await plane.tap({ position: { x: 54, y: box.height * 0.86 } });
    } else {
      await p
        .locator(".chart-inner canvas")
        .first()
        .click({
          button: "right",
          position: { x: 86, y: box.height * 0.78 },
          force: true,
        });
    }
    const alertPrice = await level();
    await title("Set price alert");
    await title("Alerts");
    const active = p.locator(".active-alert");
    assert(
      (await active.first().textContent()).includes(alertPrice.toFixed(5)),
    );
    await click(".alert-presets button:last-child");
    const target = p.getByLabel("Target price ($)");
    const preset = await target.inputValue();
    assert(+preset > 0.19);
    await snap("alert-editor");
    await p.getByText("Create alert").click();
    assert.equal(await active.count(), 2);
    await target.fill(preset);
    assert(await p.locator(".alert-inputs button").isDisabled());
    await title("Delete alert");
    assert.equal(await active.count(), 1);
    await p.keyboard.press("Escape");
    await click(".replay");
    assert(await p.locator('[title="Pick a price"]').isDisabled());
    await title("Alerts");
    assert(await p.locator(".alert-inputs button").isDisabled());
    assert(await p.locator('[title="Delete alert"]').isDisabled());
    await p.keyboard.press("Escape");
    await click(".replay");
    await click("nav button:nth-child(3)");
    await p.getByText("Market cap", { exact: true }).last().click();
    await p.waitForTimeout(550);
    assert.equal(await p.locator(".mosaic .blocks button").count(), 37);
    await snap("cap");
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
