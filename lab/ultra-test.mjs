import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
const errors = [];
page.on("pageerror", (error) => {
  console.error(error);
  errors.push(error.message);
});
page.on("response", (response) => {
  if (response.status() >= 400) errors.push(response.url());
});
const shot = async (name) => {
  if (process.env.PREVIEW_DIR) await page.screenshot({ path: process.env.PREVIEW_DIR + "/" + name + ".png" });
};
const go = async (path) => {
  await page.evaluate(
    (hash) =>
      new Promise((resolve) => {
        window.addEventListener("hashchange", () => resolve(), { once: true });
        location.hash = hash;
      }),
    path,
  );
};
async function download() {
  const file = page.waitForEvent("download");
  await page.click("#export");
  return JSON.parse(await readFile(await (await file).path()));
}
async function restore(data) {
  page.once("dialog", (d) => d.accept());
  await page.setInputFiles("#backup", {
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await page.getByText("Fortschritt importiert.").waitFor();
}
try {
  await page.goto((process.env.GRAMMATIK_URL || "http://127.0.0.1:8056/") + "grammatik/");
  await page.fill("input[type=password]", process.env.BOOK_PASSWORD);
  await page.click("form button");
  await page.waitForSelector("#switch");
  await go("1/1");
  await page.locator(".gap").first().fill("Wir");
  await page.click(".brand");
  await page.click("#switch");
  await page.waitForSelector(".ultra .hero");
  await page.waitForTimeout(900);
  await shot("ultra");
  assert.equal(await page.locator(".chapter:not(.extra)").count(), 88);
  assert.equal(await page.locator('a[href^="#partner/"]').count(), 9);
  const appendix = page.locator('a[href^="#anhang/"]');
  const routes = await appendix.evaluateAll((items) => items.map((item) => item.hash.slice(1)));
  assert.deepEqual(
    routes,
    [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15].map((id) => "anhang/" + id),
  );
  await page.getByLabel("Niveau filtern").selectOption("Anhang");
  assert.equal(await page.locator(".chapter").count(), 12);
  assert.equal(await appendix.count(), 12);
  await page.getByLabel("Niveau filtern").selectOption("");
  await page.setViewportSize({ width: 375, height: 812 });
  await shot("ultra-mobile");
  await page.selectOption(".tools select:last-of-type >> nth=1", "C1");
  await page.reload();
  await page.locator(".hero").waitFor();
  assert.equal(await page.locator(".chapter:not(.extra)").count(), 45);
  await page.click("#ticket");
  assert.equal(await page.locator(".stops button").count(), 88);
  await page.click('[data-chapter="88"]');
  await page.click(".ticket .close");
  await go("1/10");
  await page.locator("article :is(input,textarea)").first().fill("Entwurf");
  await page.reload();
  await page.waitForSelector("article");
  const both = await download();
  assert.equal(both.books.a1b1.entries["c1-num1"].values[0], "Wir");
  assert.equal(both.books.b2c1.entries["ch88-en1"].stamped, true);
  assert.equal(both.books.b2c1.entries["ch1-en10"].values[0], "Entwurf");
  await restore({ version: 1, last: "", entries: {} });
  const legacy = await download();
  assert.deepEqual(legacy.books.a1b1.entries, {});
  assert.deepEqual(legacy.books.b2c1, both.books.b2c1);
  await restore(both);
  await page.click("#switch");
  await page.waitForSelector("html:not(.ultra) .hero");
  await page.waitForTimeout(900);
  assert.equal(await page.locator(".chapter:not(.extra)").count(), 80);
  assert.deepEqual((await download()).books, both.books);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.click("#switch");
  await page.waitForSelector(".ultra .hero");
  await go("1/1");
  await shot("ultra-task");
  await page
    .locator(".responses :is(input,textarea)")
    .first()
    .fill("In diesem Jahr hat Marie keinen richtigen Urlaub gemacht.");
  await page.click("#check");
  assert.equal(await page.locator(".right").count(), 1);
  await go("49/9");
  await page.click('[data-letter="D"]');
  await page.reload();
  await page.waitForSelector(".matching");
  assert.equal(await page.locator(".match-prompts [aria-pressed=true] b").textContent(), "2");
  await shot("ultra-match");
  for (const letter of ["C", "A", "B"]) await page.click('[data-letter="' + letter + '"]');
  for (const [i, index] of [2, 1, 1, 2].entries())
    await page.locator(".responses select").nth(i).selectOption({ index });
  await page.click("#check");
  assert.equal(await page.locator("article .right").count(), 8);
  await go("8/1");
  await page.locator(".word:enabled").first().click();
  await page.reload();
  await page.waitForSelector(".word[aria-pressed=true]");
  await go("34/6");
  await page.locator("article select").first().selectOption({ index: 2 });
  await page.waitForSelector('.coloring[aria-label*="45"]');
  for (const step of ["78/5", "79/8"]) {
    await go(step);
    await page.locator(".gap").first().fill("ziehen");
    await page.reload();
    await page.waitForSelector(".crossword button span:not(:empty)");
    assert.equal(await page.locator(".crossword button span:not(:empty)").count(), 6);
  }
  await go("1/audio");
  await page.click(".tracks button");
  await page.waitForFunction(() => document.querySelector("audio").currentTime > 0.1);
  await page.setViewportSize({ width: 320, height: 710 });
  const report = await page.evaluate(async (routes) => {
    const counts = { total: 0, automatic: 0, matched: 0, marked: 0, images: 0 };
    const problems = [],
      tracks = new Set();
    async function visit(path) {
      await new Promise((resolve) => {
        window.addEventListener("hashchange", () => resolve(), { once: true });
        location.hash = path;
      });
      if (!document.querySelector("article .print") || document.body.textContent.includes("undefined"))
        problems.push("content " + path);
      document.querySelector("#reveal")?.click();
      for (const img of document.querySelectorAll("article img")) {
        counts.images++;
        for (let n = 0; !img.src && n < 250; n++) await new Promise((r) => setTimeout(r, 10));
        try {
          await img.decode();
        } catch {
          problems.push("image " + path);
        }
      }
      if (document.documentElement.scrollWidth > innerWidth + 1) problems.push("width " + path);
    }
    for (let n = 1; n <= 88; n++) {
      await visit(String(n));
      const links = [...document.querySelectorAll("aside a")].slice(1).map((a) => a.hash.slice(1));
      for (const path of links) {
        await visit(path);
        if (path.endsWith("audio")) {
          for (const b of document.querySelectorAll(".tracks button"))
            tracks.add(Number(b.textContent.slice(1)));
          continue;
        }
        counts.total++;
        if (document.querySelector("#check")) counts.automatic++;
        if (document.querySelector(".matching")) counts.matched++;
        if (document.querySelector(".word")) counts.marked++;
        if (
          !document.querySelector("article :is(input,textarea,select)") ||
          !document.querySelector(".turn") ||
          (!["68/4", "43/6"].includes(path) && !document.querySelector(".solution .print > *"))
        )
          problems.push("task " + path);
      }
    }
    const partnerLayouts = [];
    for (let n = 1; n <= 9; n++) {
      await visit("partner/" + n);
      const spread = document.querySelector(".partner > .print");
      const images = [...spread.querySelectorAll(".zoom img")];
      partnerLayouts.push(
        [
          spread.textContent.trim().length,
          ...images.map(
            (img) => `${img.parentElement.parentElement.className}:${img.naturalWidth}x${img.naturalHeight}`,
          ),
        ].join(" "),
      );
      if (!spread.textContent.trim() || !images.length || spread.querySelector(".partner-reverse"))
        problems.push("partner/" + n);
    }
    for (const path of routes) await visit(path);
    return { counts, problems, tracks: [...tracks], partnerLayouts };
  }, routes);
  console.log(report);
  assert.deepEqual(errors, []);
  assert.deepEqual(report.problems, []);
  assert.equal(report.counts.total, 499);
  assert.equal(report.counts.matched, 6);
  assert.equal(report.counts.automatic, 277);
  assert.deepEqual(
    report.tracks,
    Array.from({ length: 36 }, (_, i) => i + 2),
  );
} finally {
  await browser.close();
}
