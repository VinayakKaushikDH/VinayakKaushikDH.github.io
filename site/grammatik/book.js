import { fragment } from "./ultra.js";
import { unzipSync } from "../wortpost/export-libs.mjs";

// The appendix identifies each recording range in a raster heading.
const recordings = {
  2: 2,
  3: 4,
  4: 5,
  5: 6,
  7: 7,
  9: 9,
  10: 10,
  11: 11,
  14: 12,
  15: 13,
  16: 14,
  17: 17,
  18: 18,
  19: 20,
  20: 21,
  22: 23,
  23: 24,
  24: 25,
  25: 28,
  26: 30,
  27: 31,
  29: 32,
  31: 33,
  34: 34,
  35: 36,
  36: 37,
  37: 39,
  38: 40,
  39: 41,
  42: 42,
  43: 46,
  47: 47,
  49: 48,
  51: 60,
  52: 61,
  53: 62,
  54: 63,
  55: 64,
  57: 66,
  58: 68,
  59: 69,
  61: 70,
  62: 72,
  63: 74,
  66: 75,
  67: 76,
  68: 78,
  69: 79,
  70: 80,
  71: 81,
  72: 82,
  74: 83,
  79: 84,
  80: 85,
};
const text = (el) => el.textContent.trim().replace(/\s+/g, " ");
const number = (el) => Number(el.getAttribute("src").match(/(\d+)\.jpeg/)[1]);
const children = (el) => Array.from(el.children);

function readKeys(page) {
  const keys = {},
    marked = {};
  let id;
  for (const p of page.children) {
    if (p.querySelector("img")) {
      id = null;
      continue;
    }
    // Some paragraphs span two exercises. Switch at the link, even mid-line.
    let line = "",
      fragments = [];
    function flush() {
      if (id && line.trim()) {
        keys[id].push(line.trim().replace(/\s+/g, " "));
        (marked[id] ??= []).push(fragments);
      }
      fragments = [];
      line = "";
    }
    function walk(node) {
      if (node.nodeType === 3) {
        line += node.data;
        fragments.push({ value: node.data, underline: !!node.parentElement.closest(".ul,.ul1,.ul2,.ul3") });
      } else if (node.localName === "a" && node.hasAttribute("href")) {
        flush();
        id = node.getAttribute("href").split("#")[1];
        keys[id] ??= [];
      } else node.childNodes.forEach(walk);
    }
    walk(p);
    flush();
  }
  const combined = keys["c71-num4"].splice(1);
  combined[0] = combined[0].replace(/^5a 5b 1 ./, "1.");
  keys["c71-num5a"] = keys["c71-num5b"] = combined;
  marked["c71-num5a"] = marked["c71-num5b"] = marked["c71-num4"].splice(1);
  return { keys, marked };
}

export function readBook(buffer) {
  let total = 0;
  const files = unzipSync(new Uint8Array(buffer), {
    filter: (file) => {
      if (!/^(text\/part\d{4}\.html|images\/\d{5}\.jpeg)$/.test(file.name)) return false;
      total += file.originalSize;
      if (total > 48e6) throw Error("EPUB zu groß");
      return true;
    },
  });
  function page(i) {
    const source = new TextDecoder().decode(files["text/part" + String(i).padStart(4, "0") + ".html"]);
    const xml = new DOMParser().parseFromString(source, "application/xml");
    return xml.querySelector("body > div");
  }
  const { keys, marked } = readKeys(page(100));
  const chapters = [],
    partners = [],
    groups = [];
  for (const el of page(4).children) {
    if (el.classList.contains("toc-pt") && !text(el).startsWith("Partnerseite")) {
      if (text(el) === "Anhang") break;
      groups.push(text(el));
    }
    for (const row of el.querySelectorAll("tr")) {
      const [, title, topic] = children(row);
      if (!topic) continue;
      const n = chapters.length + 1;
      const mark = row.querySelector("img");
      chapters.push({
        n,
        group: groups.length - 1,
        title: text(topic),
        example: text(title).replace(/^\d+\s*/, ""),
        level: mark ? (number(mark) === 18 ? "A2" : "B1") : "A1",
        theory: [],
        tasks: [],
        tracks: [],
        speaking: [],
      });
    }
    for (const a of el.querySelectorAll("a[href*='Partnerseite']")) {
      partners.push({
        n: partners.length + 1,
        title: text(a).split(": ")[1],
        after: chapters.findLast((c) => c.group === groups.length - 1)?.n,
      });
    }
  }
  for (let i = 5; i <= 95; i++) {
    const part = page(i);
    const n = Number(part.id.match(/\d+/)[0]);
    if (part.id.startsWith("Partner")) {
      partners[n - 1].pages = children(part);
      continue;
    }
    const ch = chapters[n - 1];
    let section = ch.theory;
    for (const el of children(part).slice(1)) {
      if (el.classList.contains("num-para")) {
        section = [];
        const id = el.id;
        const task = {
          id,
          label: id.split("num")[1],
          prompt: text(el).replace(/^\d+[a-z]?\s*/, ""),
          body: section,
          key: keys[id] || [],
          markup: marked[id],
        };
        if (id === "c43-num7") task.keyImage = 547;
        if (/^c62-num[2-6]$/.test(id)) task.keyImage = 567;
        if (id === "c62-num3")
          task.key = ["Stell, liegt – setzen, stehe – lege, liegt – liegen, stehen – stellen, sitzen"];
        if (id === "c62-num5")
          task.key = ["steht, die, gestellt – gelegt, liegt, dem – stehen, den, gestellt – setzt, sitze"];
        ch.tasks.push(task);
      } else if (el.classList.contains("snoindent")) ch.theory.push(el);
      else section.push(el);
    }
    if (ch.tasks.length < 3 || !ch.theory.length) throw Error("Kapitel " + n);
  }
  chapters[0].example = "Ich, du, er, sie, es, wir, ihr, sie und Sie";
  chapters[13].example = "Der, das, die – ein, ein, eine";
  chapters[54].example = "Wäre, hätte, würde …";
  const ids = Object.keys(recordings).map(Number);
  let chapter;
  for (const el of page(96).children) {
    if (el.querySelector("img")) {
      const index = number(el.querySelector("img")) - 450;
      chapter = chapters[ids[index] - 1];
      for (let i = recordings[chapter.n]; i < (recordings[ids[index + 1]] || 86); i++) chapter.tracks.push(i);
    } else if (chapter) chapter.speaking.push(el);
  }
  if (chapters.length !== 80 || partners.length !== 11 || chapters.flatMap((c) => c.tasks).length !== 506)
    throw Error("Andere Ausgabe");
  const pictures = new Map();
  function picture(n) {
    if (!pictures.has(n)) {
      const data = files["images/" + String(n).padStart(5, "0") + ".jpeg"];
      pictures.set(n, URL.createObjectURL(new Blob([data], { type: "image/jpeg" })));
    }
    return pictures.get(n);
  }
  return { chapters, partners, groups, picture, page };
}

// Build fresh elements. Never insert markup, scripts or external URLs from the EPUB.
export function content(book, nodes) {
  const root = document.createElement("div");
  root.className = "print";
  function add(parent, node) {
    if (node.nodeType === 3) {
      parent.append(node.data.replaceAll("\u00a0", " "));
      return;
    }
    const tag = node.localName;
    if (tag === "img") {
      const n = book.illustrate ? null : number(node);
      const img = new Image();
      if (book.illustrate) book.illustrate(img, node.getAttribute("src"));
      else img.src = book.picture(n);
      img.alt = n === 28 ? "A2" : n === 14 ? "Ausnahme" : "Abbildung aus dem Buch";
      if (n === 28 || n === 14) {
        img.className = "mark";
        parent.append(img);
        return;
      }
      const zoom = document.createElement("button");
      zoom.className = "zoom";
      zoom.setAttribute("aria-label", "Abbildung vergrößern");
      zoom.append(img);
      parent.append(zoom);
      return;
    }
    if (tag === "a" && book.illustrate) {
      const match = node.getAttribute("href")?.match(/_Chapter(\d+)\.html/);
      if (
        match &&
        +match[1] >= 1 &&
        +match[1] <= book.chapters.length &&
        !node.closest(".end-num") &&
        !node.querySelector("img")
      ) {
        const link = document.createElement("a");
        link.href = "#" + Number(match[1]);
        parent.append(link);
        parent = link;
      }
    }
    if (tag === "table") {
      const wrap = document.createElement("div");
      wrap.className = "scroll";
      parent.append(wrap);
      parent = wrap;
    }
    if (
      [
        "p",
        "div",
        "span",
        "b",
        "i",
        "br",
        "sup",
        "sub",
        "table",
        "tbody",
        "tr",
        "td",
        "th",
        "strong",
      ].includes(tag)
    ) {
      const el = document.createElement(tag);
      if (/^[\w-]+$/.test(node.className)) el.className = node.className;
      for (const name of ["colspan", "rowspan"])
        if (node.hasAttribute(name))
          el[name === "colspan" ? "colSpan" : "rowSpan"] = Number(node.getAttribute(name));
      parent.append(el);
      parent = el;
    }
    node.childNodes.forEach((child) => add(parent, child));
  }
  if (typeof nodes === "string") nodes = fragment(nodes);
  nodes.forEach((node) => add(root, node));
  return root;
}
