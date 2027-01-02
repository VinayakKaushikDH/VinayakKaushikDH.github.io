import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1250, height: 840 }, hasTouch: true });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.setDefaultTimeout(5000);
const url = (process.env.GRAMMATIK_URL || "http://127.0.0.1:8056/") + "grammatik/";
const go = async (path) => {
  await page.goto(url + path);
  await page.waitForSelector("article > .print");
};
const count = async (selector) => page.locator(selector).count();
try {
  await page.goto(url + "?ultra#5/6");
  await page.fill("input[type=password]", process.env.BOOK_PASSWORD);
  await page.click("form button");
  await page.waitForSelector(".markable");
  const row = page.locator(".markable p:has(.word)").nth(1);
  const words = row.locator(".word");
  const end = words.last(),
    start = words.nth(-2);
  await start.click();
  await page.click("#check");
  assert.equal(await row.getAttribute("data-result"), "wrong");
  const color = () => start.evaluate((b) => getComputedStyle(b).color);
  const red = await color();
  await end.click();
  await page.click("#check");
  assert.equal(await row.getAttribute("data-result"), "right");
  assert.notEqual(await color(), red);
  assert.equal(await color(), await end.evaluate((b) => getComputedStyle(b).color));
  await page.click(".mark-tools > button");
  assert.equal(await count(".word[aria-pressed=true]"), 1);
  await start.click();
  await end.dragTo(start, { steps: 6 });
  await page.reload();
  await page.waitForSelector(".word[aria-pressed=true]");
  assert.equal(await count(".word[aria-pressed=true]"), 2);
  await start.dragTo(end, { steps: 6 });
  await start.focus();
  await page.keyboard.press("Shift+ArrowRight");
  assert.equal(await count(".word[aria-pressed=true]"), 2);
  await page.click(".mark-tools > button");
  assert.equal(await count(".word[aria-pressed=true]"), 0);
  await page.setViewportSize({ width: 375, height: 812 });
  await start.scrollIntoViewIfNeeded();
  const cdp = await page.context().newCDPSession(page);
  const touch = async (type, item) => {
    const rect = await item?.boundingBox();
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: rect ? [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }] : [],
    });
  };
  await touch("touchStart", start);
  await touch("touchMove", end);
  await touch("touchEnd");
  assert.equal(await count(".word[aria-pressed=true]"), 2);
  await go("?ultra#6/1");
  await page.locator(".destination").nth(3).tap();
  await page.click("#check");
  assert.equal(await count(".sides .term[data-result=right]"), 1);
  await page.reload();
  await page.waitForSelector(".sides .term:enabled");
  assert.equal(await count(".sides .term:disabled"), 1);
  await page.setViewportSize({ width: 1250, height: 840 });
  await page.locator(".phrase-bank .term").first().dragTo(page.locator(".destination").first());
  await page.click("#check");
  assert.equal(await count(".sides .term[data-result=right]"), 2);
  await page.click(".mark-tools > button");
  assert.equal(await count(".sides .term:enabled"), 1);
  await go("?ultra#7/1");
  assert.equal(await count(".sides .term:disabled"), 1);
  await go("?ultra#87/1");
  const comma = page.locator(".punctuation button").nth(6);
  await comma.tap();
  assert.equal(await comma.getAttribute("aria-pressed"), "true");
  await page.reload();
  await page.waitForSelector(".punctuation button[aria-pressed=true]");
  await comma.tap();
  assert.equal(await count(".punctuation button[aria-pressed=true]"), 0);
  await go("?ultra#29/1");
  assert.equal(await count(".number-pick"), 26);
  await page.locator(".number-pick").first().selectOption({ index: 1 });
  await page.click("#check");
  assert.equal(await count(".number-pick.right"), 1);
  await go("?ultra#8/1");
  const options = page.locator(".alternatives .word:enabled");
  await options.nth(0).tap();
  await options.nth(1).tap();
  await page.click("#check");
  assert.equal(await count(".word[aria-pressed=true]"), 1);
  assert.equal(await count("i[data-result=right]"), 1);
  await go("#11/1");
  const bank = page.locator(".assembly").first();
  for (const i of [0, 2, 1]) await bank.locator("button").nth(i).tap();
  await page.click("#check");
  assert.equal(await count(".assembly .right"), 1);
  await go("#23/4");
  await page.locator(".inline-pick button").first().tap();
  await page.click("#check");
  assert.equal(await count(".inline-pick[data-result=right]"), 1);
  await go("#48/1");
  await page.locator(".sort-row button").nth(1).tap();
  await page.click("#check");
  assert.equal(await count(".sort-row[data-result=right]"), 1);
  await go("#10/4");
  await page.locator(".quick-answer button").nth(2).tap();
  await page.click("#check");
  assert.equal(await count(".quick-answer[data-result=right]"), 1);
  await go("#21/2");
  await page.locator(".mark-tools [data-ink=blue]").click();
  await page.locator(".word").first().tap();
  await page.reload();
  await page.waitForSelector(".word[data-ink=blue][aria-pressed=true]");
  for (const [prefix, width] of [
    ["", 1250],
    ["?ultra", 375],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(url + prefix + "#inhalt");
    await page.waitForSelector("#list");
    await page.evaluate(() => document.fonts.ready);
    const link = page.locator(".chapter").nth(35);
    await link.evaluate((a) => a.scrollIntoView({ block: "center" }));
    const top = await link.evaluate((a) => a.getBoundingClientRect().top);
    for (const back of [false, true]) {
      await link.click();
      await page.waitForSelector(".crumb");
      if (back) await page.goBack();
      else {
        await page.locator("aside a").nth(1).click();
        await page.waitForSelector(".turn");
        await page.click(".crumb a");
      }
      await link.waitFor();
      assert.ok(Math.abs((await link.evaluate((a) => a.getBoundingClientRect().top)) - top) < 2);
    }
  }
  assert.deepEqual(errors, []);
  console.log("Workbook interactions passed");
} finally {
  await browser.close();
}
