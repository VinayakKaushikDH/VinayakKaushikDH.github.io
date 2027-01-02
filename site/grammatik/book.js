import { unzipSync } from "../wortpost/export-libs.mjs";
import { unseal } from "./vault.mjs";

export async function readBook(key, edition) {
  async function load(path) {
    const response = await fetch(edition + "/" + path + ".bin");
    if (!response.ok) throw Error("Das Übungsbuch konnte nicht geladen werden.");
    return unseal(key, await response.blob());
  }
  const bytes = await load("lessons");
  const files = unzipSync(new Uint8Array(bytes));
  const book = JSON.parse(new TextDecoder().decode(files["lessons.json"]));
  book.edition = edition;
  // Keep the original route numbers so saved links still open the same pages.
  const excluded = /^(Impressum|Vorwort|Lösungen|Buchumschlag und Titel)$/i;
  book.extras = book.extras
    .map((item, index) => ({ ...item, route: "anhang/" + (index + 1) }))
    .filter((item) => !excluded.test(item.title.trim()));
  const pictures = new Map();
  book.illustrate = async (img, name) => {
    if (!/^\d+\.jpg$/.test(name)) return;
    if (!pictures.has(name))
      pictures.set(
        name,
        load("images/" + name).then((data) => URL.createObjectURL(new Blob([data], { type: "image/jpeg" }))),
      );
    try {
      img.src = await pictures.get(name);
    } catch {
      pictures.delete(name);
      img.alt = "Abbildung nicht verfügbar. Bitte erneut öffnen.";
    }
  };
  return book;
}

// Only the requested exercise needs a DOM. Keep its printed key intact for review.
function fragment(xml) {
  const page = new DOMParser().parseFromString("<section>" + xml + "</section>", "application/xml");
  if (page.querySelector("parsererror")) throw Error("Lesefehler");
  return [...page.documentElement.children];
}

// A1–B1 kept the printed page markers but lost the destinations of index links.
// Each chapter and partner spread starts on an even page and spans two pages.
function printedPages(book) {
  const pages = new Map();
  function spread(source, route) {
    const start = source.match(/\bid="page_(\d+)"/);
    if (!start) return;
    const first = 2 * Math.floor(Number(start[1]) / 2);
    pages.set(first, route);
    pages.set(first + 1, route);
  }
  for (const chapter of book.chapters) spread(chapter.heading + chapter.theory, String(chapter.n));
  for (const partner of book.partners) spread(partner.pages, "partner/" + partner.n);
  for (const item of book.extras) {
    for (const [, page] of item.pages.matchAll(/\bid="page_(\d+)"/g)) pages.set(Number(page), item.route);
  }
  return pages;
}

// Build fresh elements. Only render known elements and local image references.
export function content(book, nodes, register = false) {
  const pages = register && book.edition === "aktiv" ? printedPages(book) : null;
  const root = document.createElement("div");
  root.className = "print";
  function add(parent, node) {
    if (node.nodeType === 3) {
      const text = node.data.replaceAll("\u00a0", " ");
      if (!pages) {
        parent.append(text);
        return;
      }
      for (const part of text.split(/(\b\d+\b)/)) {
        if (!part) continue;
        const route = pages.get(Number(part));
        if (!route) {
          parent.append(part);
          continue;
        }
        const link = document.createElement("a");
        link.href = "#" + route;
        link.textContent = part;
        parent.append(link);
      }
      return;
    }
    const tag = node.localName;
    if (tag === "img") {
      const name = node.getAttribute("src");
      const n = book.edition === "aktiv" ? parseInt(name, 10) : null;
      const img = new Image();
      book.illustrate(img, name);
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
    if (tag === "a") {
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
  fragment(nodes).forEach((node) => add(root, node));
  return root;
}
