import { readGuideProgress, saveGuideProgress } from "./progress.js";

const credit = `<footer lang="en"><a href="https://wisc.pb.unizin.org/readinggerman/">A Foundation Course in Reading German</a> · Howard Martin, revised by Alan Ng.<br>
  © 2014 Board of Regents of the University of Wisconsin System. Text and this reading adaptation
  (layout, German headings and links) licensed under <a rel="license" href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>, except where noted.</footer>`;

const normalize = (text) =>
  text
    .toLowerCase()
    .replaceAll("ß", "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ")
    .trim();

export async function loadGuide() {
  const response = await fetch("reading.json");
  if (!response.ok) throw Error();
  const groups = await response.json();
  const template = document.createElement("template");
  for (const group of groups) {
    group.pages.forEach((page, i) => {
      page.number = group.unit ? i : i + 1;
      page.group = group;
      template.innerHTML = page.html;
      page.search = normalize(
        [
          group.title,
          page.title,
          page.german,
          template.content.textContent,
        ].join(" "),
      );
    });
  }
  return {
    groups,
    pages: groups.flatMap((g) => g.pages),
    query: "",
    status: "",
  };
}

export function renderGuide(main, guide, route, { icon, esc, fmt, say, bindRailTips, art }) {
  const { groups, pages } = guide;
  const current = pages.find((p) => p.slug === route);
  const $ = (selector) => main.querySelector(selector);
  document.title =
    (current
      ? (current.number ? current.title : current.group.title) + " · "
      : "") + "Grammatik Lesebuch";
  let progress;
  try {
    progress = readGuideProgress();
  } catch {
    progress = { read: [], last: "", unavailable: true };
    say("Lesestand nicht verfügbar.");
  }
  const read = new Set(progress.read);
  function save() {
    if (progress.unavailable) return;
    try {
      saveGuideProgress({ last: progress.last, read: [...read] });
    } catch {
      say("Lesestand konnte nicht gespeichert werden.");
    }
  }
  const label = (g) =>
    g.unit ? `Unit ${fmt(g.unit)} · ${esc(g.title)}` : esc(g.title);
  const title = (p) => (p.number ? esc(p.title) : esc(p.group.title));
  const number = (p) => (p.number ? fmt(p.number) : icon("book"));
  const search = (value) =>
    `<label class="book-search">${icon("search")}<input type="search" value="${esc(value)}" placeholder="Im Buch suchen" aria-label="Im Buch suchen"></label>`;
  function mark(page) {
    return `<button class="read-mark" data-mark="${page.slug}" aria-label="Gelesen · ${title(page)}">
      <span>${icon("check")}</span>${current ? "<b></b>" : ""}</button>`;
  }
  function updateMark(button) {
    button.disabled = !!progress.unavailable;
    const done = read.has(button.dataset.mark);
    button.setAttribute("aria-pressed", done);
    button.title = done ? "Als ungelesen markieren" : "Als gelesen markieren";
    if (current)
      button.querySelector("b").textContent = done ? "Gelesen" : button.title;
  }
  function bindMarks() {
    for (const button of main.querySelectorAll("[data-mark]")) {
      updateMark(button);
      button.onclick = () => {
        const slug = button.dataset.mark;
        if (!read.delete(slug)) read.add(slug);
        save();
        if (current) {
          main.querySelectorAll("[data-mark]").forEach(updateMark);
          const link = $(".index-groups [aria-current]");
          if (read.has(slug))
            link?.insertAdjacentHTML("beforeend", icon("check"));
          else link?.querySelector(":scope > svg")?.remove();
        } else {
          list();
          $(`[data-mark="${slug}"]`)?.focus({ preventScroll: true });
        }
      };
    }
  }

  function overview() {
    const last = pages.find((p) => p.slug === progress.last);
    main.innerHTML = `
      <section class="hero"><div><small>Deutsch &nbsp; / &nbsp; Lesehilfe</small>
        <h1>Grammatik <em>Lesebuch</em></h1>
        <a class="action" href="#${last?.slug || "introduction"}">${last ? "Weiterlesen" : "Einführung lesen"} ${icon("arrow")}</a>
      </div><img class="panorama" src="${art}" alt="Zwischen Alpenbahn und Schloss wehren sich die Menschen gegen fliegende Augen und Tentakelwesen."></section>
      <section class="journey"><div class="row"><small>Mein Lesestand</small><span id="journeyStats" aria-live="polite"></span></div>
        <div class="rail unit-rail"></div></section>
      <div class="tools"><h2>Inhalt</h2>${search(guide.query)}
        <label class="filter"><span>Status</span><select aria-label="Status filtern"><option value="">Alle</option><option>Ungelesen</option><option>Gelesen</option></select></label>
      </div><div id="list"></div>${credit}`;
    $(".tools select").value = guide.status;
    $(".tools select").onchange = list;
    $(".tools input").oninput = list;
    list();
  }

  function list() {
    guide.query = $(".tools input").value;
    guide.status = $(".tools select").value;
    const q = normalize(guide.query);
    $("#journeyStats").textContent =
      `${read.size} / ${pages.length} Abschnitte gelesen`;
    const rail = $(".unit-rail");
    rail.innerHTML = groups
      .filter((g) => g.unit)
      .map((g) => {
        const n = g.pages.filter((p) => read.has(p.slug)).length;
        const total = g.pages.length;
        const current = g.pages.some((p) => p.slug === progress.last);
        return `<a href="#${g.pages[0].slug}" class="${current ? "current" : ""}" style="--progress:${(100 * n) / total}%"
          aria-label="${label(g)}, ${n} von ${total} Abschnitten gelesen">
          <i></i><span aria-hidden="true">${label(g)} <strong>${n}/${total}</strong></span></a>`;
      })
      .join("");
    bindRailTips(rail);
    $("#list").innerHTML =
      groups
        .map((g) => {
          const links = g.pages
            .filter(
              (p) =>
                p.search.includes(q) &&
                (!guide.status ||
                  read.has(p.slug) === (guide.status === "Gelesen")),
            )
            .map(
              (p) =>
                `<div class="reading-row"><a class="chapter" href="#${p.slug}"><span>${number(p)}</span><div lang="en">${esc(p.title)}<em lang="de">${esc(p.german)}</em></div>${icon("arrow")}</a>${mark(p)}</div>`,
            )
            .join("");
          return links
            ? `<section class="group"><div>${g.unit ? `<small>Unit ${fmt(g.unit)}</small>` : ""}<h3>${esc(g.title)}</h3></div><div>${links}</div></section>`
            : "";
        })
        .join("") || "<p>Keine passenden Einträge gefunden.</p>";
    bindMarks();
  }

  function showIndex() {
    const q = normalize($(".book-index input").value);
    $(".index-groups").innerHTML =
      groups
        .map((g) => {
          const matches = g.pages.filter((p) => p.search.includes(q));
          if (!matches.length) return "";
          return `<details ${q || g === current.group ? "open" : ""}><summary>${label(g)}</summary>
        ${matches
          .map(
            (
              p,
            ) => `<a href="#${p.slug}" lang="en" ${p === current ? 'aria-current="page"' : ""}>
          <span>${number(p)}</span>${esc(p.title)}${read.has(p.slug) ? icon("check") : ""}</a>`,
          )
          .join("")}</details>`;
        })
        .join("") || "<p>Keine Treffer.</p>";
  }

  function chapter() {
    const i = pages.indexOf(current);
    progress.last = current.slug;
    save();
    const turn = (p, next) =>
      p
        ? `<a href="#${p.slug}">${next ? "" : "← "}${title(p)}${next ? " →" : ""}</a>`
        : '<a href="#inhalt">Inhalt</a>';
    main.innerHTML = `
      <div class="reader">
        <div class="book-index" role="navigation" aria-label="Buchindex">
          <div class="index-head"><a href="#inhalt">← &nbsp; Inhalt</a>
          <button class="plain" aria-expanded="false" aria-controls="sections">${icon("index")} Buchindex</button></div>
          <div id="sections">${search("")}<div class="index-groups"></div></div>
        </div>
        <article>
          <div class="page-head"><small>${current.number ? label(current.group) : "Unit " + fmt(current.group.unit)}</small>
          ${mark(current)}</div>
          <h1 lang="en" tabindex="-1">${title(current)}</h1>
          <div class="prose" lang="en">${current.html}</div>
          <div class="page-end">${mark(current)}</div>
          <div class="turn">${turn(pages[i - 1], false)}${turn(pages[i + 1], true)}</div>
        </article>
      </div>`;
    for (const table of main.querySelectorAll("table")) {
      const wrap = document.createElement("div");
      wrap.className = "scroll";
      table.before(wrap);
      wrap.append(table);
    }
    const toggle = $(".index-head button");
    const index = $(".index-groups");
    function reveal() {
      const link = index.querySelector("[aria-current]");
      if (link)
        index.scrollTop +=
          link.getBoundingClientRect().top -
          index.getBoundingClientRect().top -
          index.clientHeight / 3;
    }
    toggle.onclick = () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", open);
      if (open) reveal();
    };
    $(".reader").onpointerdown = (event) => {
      if (!event.target.closest(".book-index"))
        toggle.setAttribute("aria-expanded", "false");
    };
    $(".book-index").onkeydown = (event) => {
      if (
        event.key === "Escape" &&
        toggle.getAttribute("aria-expanded") === "true"
      ) {
        toggle.click();
        toggle.focus();
      }
    };
    $(".book-index input").oninput = () => {
      showIndex();
      index.scrollTop = 0;
    };
    index.onclick = (event) => {
      if (event.target.closest("[aria-current]")) {
        toggle.setAttribute("aria-expanded", "false");
        scrollTo(0, 0);
      }
    };
    showIndex();
    reveal();
    $("article h1").focus({ preventScroll: true });
    bindMarks();
  }
  if (current) chapter();
  else overview();
}
