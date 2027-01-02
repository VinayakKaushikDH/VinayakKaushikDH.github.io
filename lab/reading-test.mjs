import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const url = (process.env.GRAMMATIK_URL || "http://127.0.0.1:8056/") + "grammatik/";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
const errors = [];
page.setDefaultTimeout(6000);
page.on("pageerror", (e) => {
  console.error(e);
  errors.push(e.message);
});
page.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.url());
});
const shot = async (name) => {
  if (process.env.PREVIEW_DIR)
    await page.screenshot({ path: process.env.PREVIEW_DIR + "/guide-" + name + ".png" });
};
const transition = async (direction) => {
  await page.waitForSelector(`html[data-transition="${direction}"]`);
  await page.waitForSelector("html:not([data-transition])");
};
const marked = async (slug, pressed) =>
  page.waitForSelector(`[data-mark="${slug}"][aria-pressed="${pressed}"]`);
const widthCheck = async () =>
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), page.viewportSize().width);

try {
  await page.goto(url + "?lesen");
  await page.waitForSelector(".hero");
  await page.evaluate(() => document.fonts.ready);
  await shot("home");
  const units = page.locator(".unit-rail a");
  assert.equal(await units.locator("i").count(), 16);
  await units.first().hover();
  await units.first().locator("span").waitFor();
  assert.equal(await units.first().locator("span").innerText(), "Unit 01 · Basics 0/11");
  const routes = await page.locator(".chapter").evaluateAll((links) => links.map((a) => a.hash));
  assert.equal(new Set(routes).size, 122);
  await page.fill(".tools input", "Wortstellung");
  await page.click('.chapter[href="#word-order"]');
  await page.waitForSelector(".prose");
  await marked("word-order", false);
  assert.equal(await page.locator(".index-groups a").count(), 122);
  assert.equal(await page.locator(".index-groups details").count(), 19);
  assert.equal(await page.locator("article input, article textarea, #ticket, .lesson").count(), 0);
  await page.click(".page-end .read-mark");
  await page.waitForSelector(".page-head [aria-pressed=true]");
  await page.reload();
  await marked("word-order", true);
  await page.fill(".book-index input", "Konjunktiv II");
  await page.click('.index-groups a[href="#subjunctive-ii-forms"]');
  await marked("subjunctive-ii-forms", false);
  await page.click(".brand");
  await page.waitForSelector(".chapter");
  assert.equal(await page.inputValue(".tools input"), "");
  await page.selectOption(".tools select", "Gelesen");
  assert.equal(await page.locator(".chapter").count(), 1);
  await page.click('[data-mark="word-order"]');
  assert.equal(await page.locator(".chapter").count(), 0);
  await page.selectOption(".tools select", "Ungelesen");
  await page.click('[data-mark="word-order"]');
  assert.equal(await page.locator(".chapter").count(), 121);
  await page.selectOption(".tools select", "");
  await page.click('.chapter[href="#noun-gender-nominative-case"]');
  await page.waitForSelector(".prose");
  await marked("noun-gender-nominative-case", false);
  await shot("chapter");
  await page.setViewportSize({ width: 375, height: 750 });
  await shot("phone");
  await page.click(".index-head button");
  await shot("index");
  await page.fill(".book-index input", "Dativ");
  await page.click('.index-groups a[href="#genitive-dative-cases"]');
  await marked("genitive-dative-cases", false);
  assert.equal(await page.isVisible("#sections"), false);
  await page.goBack();
  await page.waitForSelector(".prose");
  await marked("noun-gender-nominative-case", false);
  await page.setViewportSize({ width: 320, height: 680 });
  await page.click(".brand");
  await page.waitForSelector(".unit-rail");
  await widthCheck();
  await units.first().hover();
  assert.equal(await units.first().locator("strong").innerText(), "1/11");
  await units.last().hover();
  const tip = units.last().locator("span");
  assert.equal(await tip.innerText(), "Unit 16 · Finishing Touches 0/6");
  assert.ok(await tip.evaluate((el) => el.getBoundingClientRect().right <= innerWidth));
  const report = await page.evaluate(async (routes) => {
    const broken = [],
      overflow = [];
    let tables = 0,
      links = 0;
    for (const hash of routes) {
      await new Promise((resolve) => {
        window.addEventListener("hashchange", resolve, { once: true });
        location.hash = hash;
      });
      const article = document.querySelector(".prose");
      if (!article?.textContent.trim()) throw Error(hash);
      if (document.documentElement.scrollWidth > innerWidth) overflow.push(hash);
      tables += article.querySelectorAll("table").length;
      for (const link of article.querySelectorAll('a[href^="#"]')) {
        links++;
        if (!routes.includes(link.hash)) broken.push([hash, link.hash]);
      }
    }
    return { broken, overflow, tables, links };
  }, routes);
  console.log("Guide", report);
  assert.deepEqual(report.broken, []);
  assert.deepEqual(report.overflow, []);
  assert.equal(report.tables, 75);
  await page.click(".brand");
  await page.waitForSelector(".unit-rail");
  assert.equal(await page.locator(".read-mark[aria-pressed=true]").count(), 1);
  await page.click("#switch");
  await transition("down");
  await page.waitForSelector(".cover form");
  await page.click("#help");
  await transition("up");
  await page.waitForSelector(".hero");
  await page.click("#switch");
  await transition("down");
  await page.waitForSelector(".cover form");
  await page.setViewportSize({ width: 1366, height: 900 });

  // Exercise the same shell in a checkout without the two private archives.
  if (!process.env.BOOK_PASSWORD) {
    await page.route(/\/vault\.mjs(\?|$)/, (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: "export const unlock = () => ({}), rememberKey = async () => ({}), unseal = () => {};",
      }),
    );
    await page.route(/\/book\.js(\?|$)/, (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: `
      export const content = () => document.createElement('p');
      export function readBook(key,edition) {
        return { edition, groups: ["Test"], extras: [], partners: [], chapters: [
          {n:1, title:"Verben", example:"Lesen", group:0, level:"A1", tracks:[], tasks:[{label:"1",id:"a"}]}
        ]};
      }`,
      }),
    );
    await page.reload();
  } else {
    await page.fill('input[type="password"]', process.env.BOOK_PASSWORD);
    await page.click("form button");
  }
  await page.waitForSelector("#ticket + #help + #switch");
  await page.click("#help");
  await page.waitForSelector(".reading .hero");
  await page.waitForTimeout(300);
  await shot("wipe");
  await page.waitForSelector("html:not([data-transition])");
  await page.click("#switch");
  await transition("down");
  await page.click("#switch");
  await page.waitForSelector(".ultra .hero");
  await page.waitForSelector("html:not([data-transition])");
  await page.setViewportSize({ width: 320, height: 680 });
  await widthCheck();
  await shot("toolbar");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.click('.chapter[href="#1"]');
  if (process.env.BOOK_PASSWORD) {
    await page.click('aside a[href="#1/1"]');
    await page.waitForSelector(".responses");
  }
  await page.waitForSelector(".lesson");
  await page.click("#help");
  await page.waitForSelector(".reading .hero");
  await page.click('.chapter[href="#introduction"]');
  await page.waitForSelector(".prose");
  await marked("introduction", false);
  await page.click("#switch");
  await page.waitForSelector(".ultra .lesson");
  assert.equal(page.url(), url + (process.env.BOOK_PASSWORD ? "?ultra#1/1" : "?ultra#1"));
  await page.goBack();
  await page.waitForSelector(".prose");
  await marked("introduction", false);
  await page.goForward();
  await page.waitForSelector(".ultra .lesson");
  const download = page.waitForEvent("download");
  await page.click("#export");
  const backup = JSON.parse(await readFile(await (await download).path()));
  assert.deepEqual(backup.reading, { read: ["word-order"], last: "introduction" });
  const restore = async (data, ok = true) => {
    if (ok) page.once("dialog", (dialog) => dialog.accept());
    await page.setInputFiles("#backup", {
      name: "backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await page.getByText(ok ? "Fortschritt importiert." : /Keine gültige/).waitFor();
  };
  await restore({ ...backup, reading: { read: ["unknown"], last: "" } }, false);
  await restore({ version: 2, books: backup.books });
  await page.click("#help");
  await marked("word-order", true);
  await page.click('[data-mark="word-order"]');
  await page.click("#switch");
  await page.waitForSelector(".lesson");
  await restore(backup);
  await page.click("#help");
  await marked("word-order", true);
  assert.deepEqual(errors, []);
  console.log("Reading navigation, manual status and backup checks passed.");
} finally {
  await browser.close();
}
