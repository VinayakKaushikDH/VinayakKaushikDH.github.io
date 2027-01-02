import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const password = process.env.BOOK_PASSWORD;
const base = process.env.GRAMMATIK_URL || "http://127.0.0.1:8056/";
const browser = await chromium.launch();
const errors = [];
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
page.on("pageerror", (error) => errors.push(error.message));
const shot = async (n) => {
  if (process.env.PREVIEW_DIR) await page.screenshot({ path: process.env.PREVIEW_DIR + "/ga-" + n + ".png" });
};
async function storedKeys(seed = false) {
  return page.evaluate(
    (seed) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("de.grammatik.aktiv");
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const tx = req.result.transaction("books", "readwrite");
          const store = tx.objectStore("books");
          if (seed) store.put(new Blob(["old import"]), "a1b1");
          const keys = store.getAllKeys();
          tx.oncomplete = () => {
            req.result.close();
            resolve(keys.result);
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
    seed,
  );
}
async function login() {
  await page.fill("input[type=password]", password);
  await page.click("form button");
  await page.waitForSelector("#export");
}
async function route(path) {
  await page.evaluate((hash) => (location.hash = hash), path);
  await page.waitForFunction((hash) => location.hash.slice(1) === hash, path);
  await page.waitForTimeout(100);
}
async function fill(values) {
  for (const [i, v] of values.entries()) await page.locator("article input").nth(i).fill(v);
}
try {
  await page.goto(base);
  await page.waitForFunction(() => [...document.images].every((img) => img.complete && img.naturalWidth));
  await shot("home");
  assert.equal(await page.locator("main > a").count(), 4);
  assert.match(await page.locator('main > a[href="./grammatik/"]').innerText(), /Grammatik/);
  await page.click('a[href="./grammatik/"]');
  await shot("gate");
  await page.fill("input[type=password]", "wrong");
  await page.click("form button");
  await page.waitForSelector(".cover p:not(:empty)");
  await page.getByText(/Falsches Passwort/).waitFor();
  await login();
  await page.waitForSelector("#ticket + #help + #switch");
  const firstDot = page.locator('.rail a[href="#1"]');
  await firstDot.hover();
  await firstDot.locator("span").waitFor();
  assert.equal(await firstDot.locator("strong").innerText(), "0/7");
  assert.equal(await firstDot.evaluate((dot) => dot.style.getPropertyValue("--progress")), "0%");
  assert.equal(await page.locator(".chapter:not(.extra)").count(), 80);
  assert.equal(await page.locator('a[href^="#partner/"]').count(), 11);
  const appendix = page.locator('a[href^="#anhang/"]');
  const routes = await appendix.evaluateAll((items) => items.map((item) => item.hash.slice(1)));
  assert.deepEqual(
    routes,
    [3, 4, 5, 6, 7, 8, 10].map((id) => "anhang/" + id),
  );
  assert.equal(await page.locator("audio, .player, .tracks").count(), 0);
  await page.fill("[type=search]", "Plusquamperfekt");
  assert.equal(await page.locator(".chapter").count(), 1);
  await page.fill("[type=search]", "");
  await page.click(".hero .action");
  await page.waitForSelector(".zoom img[src]");
  await page.click(".zoom");
  await page.locator("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.click("article .action");
  await page.waitForSelector(".gap");
  assert.equal(await page.locator("aside .done").count(), 0);
  await page.waitForFunction(() => document.querySelectorAll(".scene span[style]").length === 4);
  await shot("exercise");
  await fill(["Wir", "Sie", "du", "sie"]);
  await page.click("#check");
  assert.equal(await page.locator(".wrong").count(), 1);
  await page.locator(".wrong").fill("Er");
  await page.click("#check");
  assert.equal(await page.locator(".right").count(), 4);
  await page.click(".turn a:last-child");
  await page.waitForSelector('aside a.active[href="#1/2"]');
  await page.locator(".gap").first().fill("er");
  const download = page.waitForEvent("download");
  await page.click("#export");
  const json = await readFile(await (await download).path());
  assert.equal(JSON.parse(json).books.a1b1.entries["c1-num1"].done, true);
  assert.ok((await storedKeys(true)).includes("a1b1"));
  await page.reload();
  await page.waitForSelector("#export");
  assert.equal(await page.locator("form, #lock").count(), 0);
  const stored = await storedKeys();
  assert.equal(stored.length, 1);
  assert.match(stored[0], /^key:/);
  assert.equal(await page.locator(".gap").first().inputValue(), "er");
  await page.locator(".gap").first().fill("Test");
  await page.setInputFiles("#backup", {
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await page.getByText(/Keine gültige/).waitFor();
  assert.equal(await page.locator(".gap").first().inputValue(), "Test");
  page.once("dialog", (d) => d.accept());
  await page.setInputFiles("#backup", { name: "ok.json", mimeType: "application/json", buffer: json });
  await page.getByText("Fortschritt importiert.").waitFor();
  assert.equal(await page.locator(".gap").first().inputValue(), "er");
  await page.click("#ticket");
  assert.equal(await page.locator(".stops button").count(), 80);
  const firstChapter = page.locator('[data-chapter="1"]');
  await firstChapter.click();
  await shot("ticket");
  assert.equal(await firstChapter.getAttribute("aria-pressed"), "true");
  await page.click(".ticket .close");
  await page.locator(".ticket").waitFor({ state: "detached" });
  assert.equal(await page.locator("aside a.done").count(), 7);
  assert.equal(await page.locator(".gap").first().inputValue(), "er");
  await page.click(".brand");
  await page.locator(".journey").waitFor();
  assert.equal(await page.locator(".journey b").first().textContent(), "1");
  assert.equal(await page.locator(".journey b").last().textContent(), "7");
  assert.equal(await firstDot.evaluate((dot) => dot.style.getPropertyValue("--progress")), "100%");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  await page.click("#ticket");
  await shot("ticket-mobile");
  await firstChapter.click();
  await page.fill(".ticket input", "Plusquamperfekt");
  assert.equal(await page.locator(".stops button").count(), 1);
  await page.click(".stops button");
  await page.keyboard.press("Escape");
  await page.locator(".ticket").waitFor({ state: "detached" });
  const ticketDownload = page.waitForEvent("download");
  await page.click("#export");
  const ticketJson = JSON.parse(await readFile(await (await ticketDownload).path()));
  assert.equal(ticketJson.books.a1b1.entries["c1-num1"].done, true);
  assert.equal(ticketJson.books.a1b1.entries["c1-num2"].done, false);
  assert.equal(ticketJson.books.a1b1.entries["c1-num2"].values[0], "er");
  assert.equal(ticketJson.books.a1b1.entries["c50-num1"].done, true);
  await page.click("#ticket");
  await page.click('[data-chapter="50"]');
  await page.click(".ticket .close");
  await page.locator(".ticket").waitFor({ state: "detached" });
  assert.equal(await page.locator(".journey b").first().textContent(), "0");
  assert.equal(await page.locator(".journey b").last().textContent(), "1");
  await firstDot.hover();
  assert.equal(await firstDot.locator("strong").innerText(), "1/7");
  assert.ok(
    await firstDot.evaluate(
      (dot) => Math.abs(parseFloat(dot.style.getPropertyValue("--progress")) - 100 / 7) < 0.01,
    ),
  );
  await page.setViewportSize({ width: 1366, height: 900 });
  await route("2/1");
  await page.locator(".gap").first().fill("st");
  await page.click("#check");
  assert.equal(await page.locator(".right").count(), 1);
  await route("10/3");
  await shot("pairs");
  await page.click('[data-letter="E"]');
  await page.click('[data-letter="F"]');
  await page.click('[data-letter="B"]');
  await page.reload();
  await page.waitForSelector(".match-prompts");
  assert.equal(await page.locator(".match-prompts button[aria-pressed=true] b").textContent(), "3");
  await page.setViewportSize({ width: 375, height: 812 });
  await shot("pairs-mobile");
  for (const letter of ["E", "D", "C", "A"]) await page.click('[data-letter="' + letter + '"]');
  await page.click("#check");
  assert.equal(await page.locator(".match-prompts .correct").count(), 6);
  await route("74/3a");
  await page.click("#reveal");
  assert.ok((await page.locator(".solution u").count()) > 0);
  await page.click("#mark");
  await route("2/audio");
  await page.click(".tracks button");
  await page.waitForFunction(() => document.querySelector("audio").currentTime > 0.1);
  await route("inhalt");
  assert.equal(await page.locator("audio, .player, .tracks").count(), 0);
  await page.setViewportSize({ width: 375, height: 812 });
  await shot("index");
  const level = page.getByLabel("Niveau filtern");
  const status = page.getByLabel("Status filtern");
  await status.selectOption("Offen");
  await level.selectOption("Anhang");
  assert.equal(await page.locator(".chapter").count(), 7);
  assert.ok(await status.isDisabled());
  await page.fill("[type=search]", "Register");
  assert.equal(await appendix.count(), 1);
  await appendix.click();
  const link = page.locator('.partner .print a[href^="#"]').first();
  const destination = await link.getAttribute("href");
  assert.match(destination, /^#\d+$/);
  await link.click();
  await page.waitForSelector(".heading");
  assert.equal(new URL(page.url()).hash, destination);
  await page.click(".brand");
  await page.fill("[type=search]", "");
  await level.selectOption("");
  assert.equal(await status.inputValue(), "Offen");
  await level.selectOption("Anhang");
  await page.reload();
  await level.waitFor();
  assert.equal(await level.inputValue(), "Anhang");
  assert.equal(await appendix.count(), 7);
  await level.selectOption("");
  await route("1/1");
  await shot("mobile");
  await page.setViewportSize({ width: 320, height: 700 });
  const summary = await page.evaluate(async (routes) => {
    let checked = 0,
      total = 0;
    let matches = 0;
    const overflow = [],
      tracks = [],
      missing = [];

    const go = async (path) => {
      if (location.hash === "#" + path) return;
      const event = new Promise((resolve) => window.addEventListener("hashchange", resolve, { once: true }));
      location.hash = path;
      await event;
      if (document.documentElement.scrollWidth > innerWidth + 1) overflow.push(path);
    };
    for (let n = 1; n <= 80; n++) {
      await go(String(n));
      if (
        !document.querySelector(".reminder p")?.textContent ||
        !document.querySelector(".print")?.childElementCount
      )
        missing.push(n);
      const steps = Array.from(document.querySelectorAll("aside a"))
        .slice(1)
        .map((a) => a.hash.slice(1));
      for (const path of steps) {
        await go(path);
        if (path.endsWith("audio")) {
          tracks.push(
            ...Array.from(document.querySelectorAll(".tracks button")).map((el) => +el.innerText.slice(1)),
          );
          continue;
        }
        total++;
        if (document.querySelector(".matching")) matches++;
        if (document.querySelector("article > .print .li-num-para")) missing.push("pair " + path);
        if (!document.querySelector("article :is(input,textarea)") || !document.querySelector(".turn"))
          missing.push(path);
        if (document.querySelector("#check")) checked++;
        if (!document.querySelector("#reveal") && !document.querySelector("#mark:not([hidden])"))
          missing.push(path);
      }
    }
    for (let p = 1; p <= 11; p++) {
      await go("partner/" + p);
      const scans = document.querySelectorAll(".partner > .print .zoom img");
      if (scans.length !== 2 || !scans[1].classList.contains("partner-reverse"))
        missing.push(`partner/${p}: ${scans.length} scans`);
    }
    for (const path of routes) {
      await go(path);
      if (!document.querySelector(".partner .print")?.childElementCount) missing.push(path);
    }
    return { checked, total, overflow, missing, tracks, matches };
  }, routes);
  console.log(summary);
  assert.equal(summary.total, 506);
  assert.equal(summary.checked, 409);
  assert.equal(summary.matches, 30);
  assert.deepEqual(summary.missing, []);
  assert.deepEqual(summary.overflow, []);
  assert.deepEqual(
    summary.tracks,
    Array.from({ length: 84 }, (_, i) => i + 2),
  );
  assert.deepEqual(errors, []);
  console.log("Workbook checks passed");
} finally {
  if (errors.length) console.log(errors);
  await browser.close();
}
