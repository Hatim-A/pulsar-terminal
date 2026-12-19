import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const root = "captures/" + (process.argv[2] || "budget");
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
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (s) => p.locator(s).first().click();
    async function shot(name) {
      await p.mouse.move(0, 0);
      await p.waitForTimeout(200);
      const overflow = await p.evaluate(() => {
        const nodes = document.querySelectorAll(
          ".ticket,.costs,.order-fields,.size-field,.unit-picker button,.trade,.pair-result,.pair-result button,.finder,.quick-pairs button,.sheet,.stock-info,.map-bottom,.pair-identity b",
        );
        const bad = [...nodes]
          .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 2)
          .map((n) => [
            n.className,
            n.textContent.slice(0, 30),
            n.scrollWidth - n.clientWidth,
          ]);
        if (document.documentElement.scrollWidth > innerWidth)
          bad.push(["viewport"]);
        return bad;
      });
      if (overflow.length) errors.push([w, name, overflow]);
      console.log(w, name, JSON.stringify(overflow));
      await p.screenshot({ path: root + "/" + w + "-" + name + ".png" });
    }
    await p.goto((process.env.URL || "http://localhost:4173/") + "?feed=sim");
    await p.locator(".trade").waitFor();
    await p.locator(".boot").waitFor({ state: "hidden" });
    await p.evaluate(() => document.fonts.ready);
    const search = p.locator(".finder input");
    const press = (key) => p.keyboard.press(key);
    const palette = async () => {
      await press("Control+k");
      await p.locator(".finder input:focus").waitFor();
    };
    await palette();
    await shot("command");
    const mini = p.locator(".quick-pairs button").first();
    assert((await mini.locator(".spark").boundingBox()).width > 60);
    assert((await mini.locator(".logo img").boundingBox()).width >= 18);
    await search.fill("btc/usdt");
    await press("Enter");
    assert.equal(
      (await p.locator(".instrument b").textContent()).replaceAll(" ", ""),
      "BTC/USDT",
    );
    await click(".add-symbol");
    const filter = (name) =>
      p.locator(".pair-filters").getByText(name, { exact: true }).click();
    await filter("Memes");
    assert.equal(await p.locator(".pair-result").count(), 10);
    await shot("memes");
    await search.fill("$BRETT");
    await click(".watch-star");
    await click(".clear-search");
    await filter("Starred");
    assert.equal(await p.locator(".pair-result").count(), 9);
    await filter("All");
    await search.fill("no match");
    await click(".pair-empty button");
    await search.fill("PEPE / usdt");
    await shot("pair");
    await press("Enter");
    await click(".unit-picker button:last-child");
    const cap = p.getByLabel("USDT budget", { exact: true });
    const submit = p.locator(".trade");
    const checkVisible = async () => {
      if (!mobile) return;
      await p.waitForFunction(
        () => {
          const order = document.querySelector(".trade");
          const box = order.getBoundingClientRect();
          const bar = document
            .querySelector(".mobile-nav")
            ?.getBoundingClientRect();
          const hit = document.elementFromPoint(
            box.x + box.width / 2,
            box.y + box.height / 2,
          );
          return (
            box.top >= 0 &&
            box.bottom < (bar?.top ?? innerHeight) &&
            order.contains(hit)
          );
        },
        undefined,
        { timeout: 3000 },
      );
    };
    const tradeCount = () => p.locator(".fill-link").count();
    const before = await tradeCount();
    for (const invalid of ["0.000001", "500000", "2.0000001", "-1"]) {
      await cap.fill(invalid);
      assert(await submit.isDisabled());
      await press("Shift+Enter");
      assert.equal(await tradeCount(), before);
    }
    await cap.fill("100");
    assert.match(await submit.innerText(), /Buy [\d,]+ PEPE/i);
    await checkVisible();
    if (mobile) {
      const note = p.locator(".toast");
      if (await note.isVisible()) {
        const box = await note.boundingBox();
        assert(box.y + box.height < (await submit.boundingBox()).y);
        await click(".dismiss-notice");
        await note.waitFor({ state: "hidden" });
      }
    }
    await shot("market");
    await submit.click();
    await click(".fill-link");
    const value = Number(
      await p.locator(".receipt").getAttribute("data-value"),
    );
    assert(
      value <= 100_000_000 && value > 99_000_000,
      "Market fill must respect the USDT ceiling",
    );
    await press("Escape");
    await p.getByLabel("Order type").selectOption("Limit");
    const limit = p.getByLabel("Limit price", { exact: true });
    await limit.fill("0.0000100000");
    await cap.fill("125");
    assert.match(await submit.innerText(), /12,500,000 PEPE/);
    await checkVisible();
    await shot("limit");
    await palette();
    await search.fill("PEPE-USDT");
    await press("Enter");
    assert.equal(await cap.inputValue(), "125");
    assert.equal(await limit.inputValue(), "0.0000100000");
    await submit.click();
    await p.locator(".orders [title='12,500,000']").waitFor();
    await p.locator(".orders").getByText("Cancel").click();
    await click(".unit-picker button:first-child");
    assert.equal(
      await p.getByLabel("Quantity", { exact: true }).inputValue(),
      "12500000",
    );
    await click(".unit-picker button:last-child");
    assert.equal(await cap.inputValue(), "125");
    await p.locator(".seg button:last-child").click();
    assert.equal(await cap.count(), 0);
    assert.equal(
      await p.getByLabel("Quantity", { exact: true }).inputValue(),
      "12500000",
    );
    await press("2");
    await p.getByLabel("Fly to coin", { exact: true }).selectOption("PEPE");
    const star = p.locator(".galaxy .watch-star");
    assert.equal(await star.getAttribute("aria-pressed"), "true");
    await star.click();
    assert.equal(await star.getAttribute("aria-pressed"), "false");
    if (mobile && (await p.locator(".dismiss-notice").isVisible())) {
      await click(".dismiss-notice");
      await p.locator(".toast").waitFor({ state: "hidden" });
    }
    await shot("planet");
    await press("1");
    await click(".add-symbol");
    await filter("Starred");
    await search.fill("PEPE");
    await p.locator(".pair-empty").waitFor();
    await p.close();
  }
} finally {
  await browser.close();
}
assert.deepEqual(errors, []);
