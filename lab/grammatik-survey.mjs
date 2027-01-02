import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const totals = {};
const p = await browser.newPage({ viewport: { width: 320, height: 740 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
try {
  for (const ultra of [false, true]) {
    await p.goto(
      (process.env.GRAMMATIK_URL || "http://127.0.0.1:8056/") + "grammatik/" + (ultra ? "?ultra" : ""),
    );
    if (!ultra) {
      await p.fill("input[type=password]", process.env.BOOK_PASSWORD);
      await p.click("form button");
    }
    await p.waitForSelector("#switch");
    const audit = await p.evaluate(async (ultra) => {
      const audit = {};
      async function visit(path) {
        await new Promise((resolve) => {
          window.addEventListener("hashchange", resolve, { once: true });
          location.hash = path;
        });
      }
      for (let n = 1; n <= (ultra ? 88 : 80); n++) {
        await visit(String(n));
        for (const path of [...document.querySelectorAll("aside a")].slice(1).map((a) => a.hash.slice(1))) {
          if (path.endsWith("audio")) continue;
          await visit(path);
          const root = document.querySelector("article > .print");
          if (!root) throw Error(path);
          const categories = {
            conjugation: ".verb-table",
            sorting: ".position-table,.sort-row,.number-pick",
            punctuation: ".punctuation",
            ordering: ".phrase-bank",
            matching: ".matching",
            puzzles: ".crossword,.coloring",
            choices: ".inline-pick,.quick-answer,select",
            marking: ".word",
            gaps: ".gap",
          };
          let kind = root.classList.contains("alternatives")
            ? "choices"
            : Object.keys(categories).find((name) => root.querySelector(categories[name]));
          if (!kind) {
            const text = root.cloneNode(true);
            text.querySelectorAll(".responses,textarea,button").forEach((el) => el.remove());
            if (root.querySelector("img") && !text.textContent.trim()) kind = "image";
            else if (/tabelle|sortieren/i.test(document.querySelector("article h3").textContent))
              kind = "table";
            else if (root.querySelector(".responses")) kind = "written";
            else kind = "open";
          }
          audit[path] = {
            kind,
            checked: !!document.querySelector("#check"),
            width: document.documentElement.scrollWidth,
          };
        }
      }
      return audit;
    }, ultra);
    const rows = Object.entries(audit);
    const edition = ultra ? "B2–C1" : "A1–B1";
    assert.equal(rows.length, ultra ? 499 : 506);
    assert.deepEqual(
      rows.filter(([, a]) => a.width > 321),
      [],
    );
    console.log(
      edition,
      rows.length,
      "exercises,",
      rows.filter(([, a]) => a.checked).length,
      "automatic checks",
    );
    for (const kind of new Set(rows.map(([, a]) => a.kind))) {
      const ids = rows.filter(([, a]) => a.kind === kind).map(([k]) => k);
      (totals[kind] ??= {})[edition] = ids.length;
      if (process.env.SHOW_IDS) console.log(kind, ids.join(" "));
    }
  }
  console.table(totals);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
