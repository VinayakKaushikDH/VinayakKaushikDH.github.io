import { ultraReminders } from "./ultra-reminders.js";
import { backup, importBackup, readProgress, writeProgress, empty } from "./progress.js";
import { prepare, check } from "./practice.js";
import { reminders } from "./reminders.js";
import { unlock, unseal, rememberKey } from "./vault.mjs";
import { loadGuide, renderGuide } from "./reading.js";
import { readBook, content } from "./book.js";

const $ = (s) => document.querySelector(s);
const main = $("main");
const editions = {
  reading: { name: "Lesebuch", range: "Lesehilfe", art: "jenseits.webp" },
  a1b1: {
    name: "aktiv",
    range: "A1 – B1",
    levels: ["A1", "A2", "B1", "Anhang"],
    art: "reise.webp",
    filter: "grammatik-aktiv-level",
    hints: reminders,
  },
  b2c1: {
    name: "ultraaktiv",
    range: "B2 – C1",
    levels: ["B2", "C1", "Anhang"],
    art: "ruinen.webp",
    filter: "grammatik-ultraaktiv-level",
    hints: ultraReminders,
  },
};
const books = {};
// Hash routes replace the entire list before the browser can restore it.
history.scrollRestoration = "manual";
const positions = {};
function rememberList() {
  if (!$("#list")) return;
  const row =
    $("#list .chapter:focus") ||
    [...document.querySelectorAll("#list .chapter")].find((link) => link.getBoundingClientRect().bottom > 0);
  positions[active] = {
    y: scrollY,
    hash: scrollY ? row?.hash : null,
    top: row?.getBoundingClientRect().top,
    query,
    statusFilter,
  };
}
function restoreList() {
  const pos = positions[active];
  const row =
    pos?.hash && [...document.querySelectorAll("#list .chapter")].find((link) => link.hash === pos.hash);
  scrollTo(0, row ? scrollY + row.getBoundingClientRect().top - pos.top : pos?.y || 0);
}
function requested() {
  const params = new URLSearchParams(location.search);
  return params.has("lesen") ? "reading" : params.has("ultra") ? "b2c1" : "a1b1";
}
let active = requested(),
  edition = editions[active];
const ultra = () => active === "b2c1";
const reading = () => active === "reading";
const gate = $(".cover");
const gateHeader = $("header").innerHTML;
function theme() {
  document.documentElement.classList.toggle("ultra", ultra());
  document.documentElement.classList.toggle("reading", reading());
}
function cover() {
  theme();
  main.replaceChildren(gate);
  $("header").innerHTML = gateHeader;
  $("header span").textContent = "Deutsch / " + edition.range;
  $(".cover em").textContent = edition.name;
  $(".panorama").src = edition.art;
  document.title = "Grammatik " + edition.name + " · " + edition.range;
  if (reading()) {
    $(".cover small").textContent = "Das Nachschlagewerk";
  } else {
    $(".cover small").textContent = "Das Übungsbuch · Nº 04";
    $("header").insertAdjacentHTML("beforeend", `<nav>${toolbarButton(["help", "Lesehilfe öffnen"])}</nav>`);
    $("#help").onclick = () => switchBook("reading");
  }
}
const fmt = (n) => String(n).padStart(2, "0");
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const icons = {
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14m0 3v.15",
  index: "M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13",
  ticket:
    "M2 5h20v4.5a2.5 2.5 0 0 0 0 5V19H2v-4.5a2.5 2.5 0 0 0 0-5ZM16 5v2m0 4v2m0 4v2M10 8l1.2 2.6 2.8.4-2 2 .45 2.8L10 14.5l-2.45 1.3L8 13l-2-2 2.8-.4Z",
  import: "M12 16V3m-5 8 5 5 5-5M4 15v6h16v-6",
  export: "M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6",
  arrow: "M3 12h18m-7-7 7 7-7 7",
  search: "M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0",
  book: "M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15",
  check: "M4 12l5 5L20 6",
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
function toolbarButton([name, label]) {
  return `<button id="${name}" title="${label}" aria-label="${label}">${icon(name === "switch" ? "arrow" : name)}</button>`;
}
let book,
  bookKey,
  soundURL,
  state = empty(),
  statusFilter = "",
  levelFilter = "",
  query = "";
const entry = (id) => state.entries[id] || {};
const solved = (id) => entry(id).done;
const count = (ch) => ch.tasks.filter((t) => solved(t.id)).length;
const complete = (ch) => count(ch) === ch.tasks.length;
const started = (ch) => ch.tasks.some((t) => state.entries[t.id]);
const route = () => location.hash.slice(1);
function say(message) {
  const toast = $("#toast");
  toast.textContent = message;
  clearTimeout(say.timer);
  say.timer = setTimeout(() => (toast.textContent = ""), 4500);
}
function save() {
  try {
    writeProgress(active, state);
  } catch {
    say("Speichern fehlgeschlagen. Bitte den Fortschritt exportieren.");
  }
}

const form = $("form");
let workbookReturn = history.state?.workbook || { id: "a1b1", hash: "#inhalt", y: 0 };
form.onsubmit = (e) => {
  e.preventDefault();
  openWorkbook(bookKey);
};
async function load(id) {
  if (id === "reading") return (books[id] ??= await loadGuide());
  return (books[id] ??= await readBook(bookKey, id === "b2c1" ? "ultra" : "aktiv"));
}

async function openWorkbook(storedKey) {
  const status = $(".cover p");
  const button = $("form button");
  const help = $("#help");
  help.disabled = true;
  button.disabled = true;
  status.textContent = "Buch wird geöffnet …";
  try {
    bookKey = storedKey || (await unlock($("input").value));
    await load(active);
    let saved = true;
    if (!storedKey) await rememberKey(bookKey).catch(() => (saved = false));
    form.reset();
    display(active);
    if (!saved) say("Zugang konnte nicht gespeichert werden.");
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
    help.disabled = false;
  }
}
async function start() {
  cover();
  const help = $("#help");
  if (help) help.disabled = true;
  bookKey = await rememberKey().catch(() => null);
  if (help) help.disabled = false;
  window.onhashchange = () => {
    if (requested() === active && book) render();
  };
  window.onpopstate = () => {
    if (requested() !== active) switchBook(requested(), false);
  };
  if (reading()) {
    try {
      await load(active);
      display(active);
    } catch {
      $(".cover p").textContent = "Lesehilfe nicht verfügbar. Bitte neu laden.";
    }
  } else if (bookKey) {
    $("input[type=password]").disabled = true;
    $("input[type=password]").hidden = true;
    await openWorkbook(bookKey);
  }
  if (!reading()) form.hidden = false;
}
let switching = false;
start();

async function switchBook(id, push = true) {
  if (switching) return;
  switching = true;
  const control = id === "reading" ? $("#help") : $("#switch");
  control?.setAttribute("aria-busy", "true");
  const returning = reading();
  const vertical = returning || id === "reading";
  const root = document.documentElement;
  try {
    const art = new Image();
    art.src = editions[id].art;
    await Promise.all([id === "reading" || bookKey ? load(id) : null, art.decode().catch(() => {})]);
    const change = () => {
      if (push) {
        if (id === "reading") workbookReturn = { id: active, hash: location.hash, y: scrollY };
        const path = id === "reading" ? "?lesen" : id === "b2c1" ? "?ultra" : location.pathname;
        history.pushState(
          id === "reading" ? { workbook: workbookReturn } : null,
          "",
          path + (returning ? workbookReturn.hash : "#inhalt"),
        );
      }
      display(id);
      if (returning && id === workbookReturn.id && location.hash === workbookReturn.hash && !$("#list"))
        scrollTo(0, workbookReturn.y);
      $(returning ? "#help" : "#switch")?.focus({ preventScroll: true });
    };
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (vertical) root.dataset.transition = returning ? "down" : "up";
      await document.startViewTransition(change).finished;
    } else change();
  } catch {
    say("Buchwechsel fehlgeschlagen. Bitte erneut versuchen.");
  } finally {
    delete root.dataset.transition;
    control?.removeAttribute("aria-busy");
    switching = false;
    if (requested() !== active && (books[requested()] || (!bookKey && requested() !== "reading")))
      switchBook(requested(), false);
  }
}

function display(id) {
  rememberList();
  active = id;
  book = books[id];
  edition = editions[id];
  theme();
  if (reading()) {
    workbookReturn = history.state?.workbook || workbookReturn;
    const name = editions[workbookReturn.id].name;
    $("header").innerHTML =
      `<a href="#inhalt" class="brand">${icon("book")}<span>Grammatik <em>Lesebuch</em></span></a>
      <nav><button id="switch" aria-label="Zurück zu Grammatik ${name}">${icon("arrow")} ${name}</button></nav>`;
    $("#switch").onclick = () => switchBook(workbookReturn.id);
    render("display");
    return;
  }
  if (!book) {
    cover();
    form.hidden = false;
    scrollTo(0, 0);
    return;
  }
  query = positions[id]?.query || "";
  statusFilter = positions[id]?.statusFilter || "";
  levelFilter = "";
  state = empty();
  let saved = true;
  try {
    state = readProgress(id, book);
    const level = localStorage.getItem(edition.filter);
    if (edition.levels.includes(level)) levelFilter = level;
  } catch {
    saved = false;
  }
  const other = ultra() ? "a1b1" : "b2c1";
  $("header").innerHTML =
    `<a href="#inhalt" class="brand">${icon("book")}<span>Grammatik <em>${edition.name}</em></span></a>
    <nav>${[
      ["import", "Fortschritt importieren"],
      ["export", "Fortschritt aller Bücher exportieren"],
      ["ticket", "Cheat-Modus · Kapitel markieren"],
      ["help", "Lesehilfe öffnen"],
      ["switch", "Zu Grammatik " + editions[other].name + " · " + editions[other].range],
    ]
      .map(toolbarButton)
      .join("")}</nav>`;
  $("#help").onclick = () => switchBook("reading");
  $("#switch").onclick = () => switchBook(other);
  $("#ticket").onclick = ticket;
  $("#ticket").setAttribute("aria-haspopup", "dialog");
  $("#export").onclick = download;
  $("#import").onclick = () => $("#backup").click();
  $("#backup").onchange = restore;
  render("display");
  if (!saved) say("Lokaler Speicher nicht verfügbar. Fortschritt bitte exportieren.");
}

function render(event) {
  if (event !== "display") rememberList();
  $("#toast").textContent = "";
  $("audio")?.pause();
  if (soundURL) {
    URL.revokeObjectURL(soundURL);
    soundURL = null;
  }
  if (reading()) {
    if (!history.state?.workbook) history.replaceState({ workbook: workbookReturn }, "");
    renderGuide(main, book, route(), { icon, esc, fmt, say, bindRailTips, art: edition.art });
    if ($("#list")) restoreList();
    else scrollTo(0, 0);
    return;
  }
  const [chapter, section] = route().split("/");
  const ch = book.chapters[Number(chapter) - 1];
  const appendix = chapter === "anhang" && book.extras.find((item) => item.route === route());
  if (ch) {
    if (event !== "restore") {
      state.last = String(ch.n);
      if (ch.tasks.some((task) => task.label === section) || (section === "audio" && ch.tracks.length))
        state.last += "/" + section;
      save();
    }
    lesson(ch, section);
  } else if (chapter === "partner" && book.partners[Number(section) - 1])
    partner(book.partners[Number(section) - 1]);
  else if (appendix) partner(appendix);
  else overview();
  if ($("#list")) restoreList();
  else scrollTo(0, 0);
  document.title = (ch ? ch.title + " · " : "") + "Grammatik " + edition.name;
}

function bindRailTips(rail) {
  for (const dot of rail.children) {
    dot.onpointerenter = dot.onfocus = () => {
      const tip = dot.querySelector("span");
      const rect = dot.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const edge = tip.offsetWidth / 2 + 8;
      tip.style.left = Math.max(edge, Math.min(innerWidth - edge, center)) - rect.left + "px";
    };
  }
}

function overview() {
  const { chapters, groups } = book;
  let current = chapters[Number(state.last.split("/")[0]) - 1];
  const resume = current && !complete(current);
  if (!resume) current = chapters.find((c) => !complete(c)) || chapters[0];
  main.innerHTML = `
    <section class="hero"><div><small>Deutsch &nbsp; / &nbsp; ${edition.range}</small>
      <h1>Grammatik <em>${edition.name}</em></h1>
      <a class="action" href="#${resume ? state.last : current.n}">${resume ? "Weiterlernen" : "Kapitel " + fmt(current.n) + " öffnen"} ${icon("arrow")}</a>
    </div><img class="panorama" src="${edition.art}" alt=""></section>
    <section class="journey"><div class="row"><small>Meine Reise</small><span id="journeyStats"></span></div>
    <div class="rail" id="journeyRail"></div></section>
    <div class="tools"><h2>Inhalt</h2><label>${icon("search")}<input type="search" placeholder="Kapitel suchen" aria-label="Kapitel suchen" value="${esc(query)}"></label>
    <label class="filter"><span>Status</span><select aria-label="Status filtern"><option value="">Alle</option><option>In Arbeit</option><option>Erledigt</option><option>Offen</option></select></label>
    <label class="filter"><span>Niveau</span><select aria-label="Niveau filtern"><option value="">Alle</option>${edition.levels.map((l) => `<option>${l}</option>`).join("")}</select></label></div>
    <div id="list"></div>
    <footer>Grammatik aktiv · Friederike Jin &amp; Ute Voß · Cornelsen<br>Dein Fortschritt bleibt in diesem Browser.</footer>`;
  const selects = [...document.querySelectorAll(".tools select")];
  const statusSelect = selects[0];
  const levelSelect = selects[1];
  levelSelect.value = levelFilter;
  function list() {
    query = $(".tools input").value;
    levelFilter = levelSelect.value;
    const appendixOnly = levelFilter === "Anhang";
    statusSelect.disabled = appendixOnly;
    statusSelect.value = appendixOnly ? "" : statusFilter;
    $(".tools input").placeholder = appendixOnly ? "Anhang durchsuchen" : "Kapitel suchen";
    $(".journey").hidden = appendixOnly;
    const levelChapters = chapters.filter((c) => !levelFilter || c.level.includes(levelFilter));
    const levelDone = levelChapters.filter(complete).length;
    const levelProgress = levelChapters.reduce((sum, c) => sum + count(c), 0);
    $("#journeyStats").innerHTML =
      `<b>${levelDone}</b> / ${levelChapters.length} Kapitel &ensp; · &ensp; <b>${levelProgress}</b> / ${levelChapters.reduce((sum, c) => sum + c.tasks.length, 0)} Übungen`;
    const rail = $("#journeyRail");
    rail.innerHTML = levelChapters
      .map((c) => {
        const done = count(c);
        const total = c.tasks.length;
        const title = esc(c.title);
        return `<a href="#${c.n}" class="${c === current ? "current" : ""}" style="--progress:${(100 * done) / total}%"
          aria-label="Kapitel ${c.n}, ${title}, ${done} von ${total} Übungen erledigt">
          <i></i><span aria-hidden="true">${fmt(c.n)} · ${title} <strong>${done}/${total}</strong></span></a>`;
      })
      .join("");
    bindRailTips(rail);
    let html = "";
    groups.forEach((name, index) => {
      if (appendixOnly) return;
      const matches = chapters.filter(
        (c) =>
          c.group === index &&
          [fmt(c.n), c.title, c.example, name].join(" ").toLowerCase().includes(query.trim().toLowerCase()) &&
          (!levelFilter || c.level.includes(levelFilter)) &&
          (!statusFilter ||
            (statusFilter === "Erledigt" && complete(c)) ||
            (statusFilter === "Offen" && !complete(c)) ||
            (statusFilter === "In Arbeit" && started(c) && !complete(c))),
      );
      const extra = book.partners.find((p) => chapters[p.after - 1].group === index);
      const showExtra =
        extra &&
        !statusFilter &&
        !levelFilter &&
        (!query || extra.title.toLowerCase().includes(query.toLowerCase()));
      if (!matches.length && !showExtra) return;
      html += `<section class="group"><div><small>Teil ${fmt(index + 1)}</small><h3>${esc(name)}</h3></div><div>
        ${matches.map((c) => `<a class="chapter" href="#${c.n}"><span>${fmt(c.n)}</span><div>${esc(c.title)}<em>${esc(c.example)}</em></div><small>${c.level}</small><span>${complete(c) ? icon("check") : count(c) + " / " + c.tasks.length}</span>${icon("arrow")}</a>`).join("")}
        ${showExtra ? `<a class="chapter extra" href="#partner/${extra.n}">${icon("book")}<div>Partnerseite · ${esc(extra.title)}</div><span></span><span>${solved("p" + extra.n) ? icon("check") : ""}</span>${icon("arrow")}</a>` : ""}
      </div></section>`;
    });
    if (appendixOnly || (!statusFilter && !levelFilter)) {
      const links = book.extras
        .map((item) =>
          item.title.toLowerCase().includes(query.trim().toLowerCase())
            ? `<a class="chapter extra" href="#${item.route}">${icon("book")}<div>${esc(item.title)}</div><span></span><span></span>${icon("arrow")}</a>`
            : "",
        )
        .join("");
      if (links) html += `<section class="group"><div><h3>Anhang</h3></div><div>${links}</div></section>`;
    }
    $("#list").innerHTML = html || "<p>Keine passenden Einträge gefunden.</p>";
  }
  statusSelect.onchange = () => {
    statusFilter = statusSelect.value;
    list();
  };
  levelSelect.onchange = () => {
    try {
      localStorage.setItem(edition.filter, levelSelect.value);
    } catch {
      say("Niveau konnte nicht gespeichert werden.");
    }
    list();
  };
  $(".tools input").oninput = list;
  list();
}

function lesson(ch, section) {
  main.innerHTML = `<div class="crumb"><a href="#inhalt">← &nbsp; Inhalt</a><small>Kapitel ${fmt(ch.n)} &nbsp; · &nbsp; ${ch.level}</small></div>
    <div class="heading"><h1>${esc(ch.title)}</h1><em>${esc(ch.example)}</em></div>
    <div class="lesson"><aside><a href="#${ch.n}" class="${!section ? "active" : ""}">Theorie</a>
      ${ch.tasks.map((t) => `<a href="#${ch.n}/${t.label}" class="${section === t.label ? "active" : ""} ${solved(t.id) ? "done" : ""}"><span>Übung </span>${t.label}</a>`).join("")}
      ${ch.tracks.length ? `<a href="#${ch.n}/audio" class="${section === "audio" ? "active" : ""} ${solved("s" + ch.n) ? "done" : ""}">Sprechen</a>` : ""}</aside>
      <article></article></div>`;
  const article = $("article");
  const index = ch.tasks.findIndex((t) => t.label === section);
  if (index !== -1) exercise(ch, index, article);
  else if (section === "audio" && ch.tracks.length) speaking(ch, article);
  else {
    article.innerHTML = `<div class="reminder"><small>Merke</small><p>${edition.hints[ch.n - 1]}</p></div>`;
    article.append(content(book, ch.theory));
    const heading = document.createElement("details");
    heading.innerHTML = "<summary>Kapitelüberschrift im Buch</summary>";
    heading.ontoggle = () => {
      if (heading.open && !heading.querySelector(".print")) heading.append(content(book, ch.heading));
    };
    article.append(heading);
    article.insertAdjacentHTML(
      "beforeend",
      `<a class="action" href="#${ch.n}/${ch.tasks[0].label}">Übungen beginnen ${icon("arrow")}</a>`,
    );
  }
}

function download() {
  let data;
  try {
    data = backup(active, state);
  } catch {
    say("Lernstände konnten nicht gelesen werden.");
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  a.download = "Grammatik-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
async function restore(e) {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  try {
    if (file.size > 12e6) throw Error();
    const updated = await importBackup(JSON.parse(await file.text()), load);
    if (updated) {
      if (updated[active]) {
        state = updated[active];
        render("restore");
      }
      say("Fortschritt importiert.");
    }
  } catch {
    say("Keine gültige Fortschrittsdatei. Dein Stand bleibt erhalten.");
  }
}

function exercise(ch, index, article) {
  const task = { ...ch.tasks[index] };
  const { id, label, prompt, keyImage } = task;
  article.innerHTML = `<small>Übung ${label}${task.level ? " · " + task.level : ""}</small><h3>${esc(prompt)}</h3>`;
  article.insertAdjacentHTML(
    "beforeend",
    `<details class="tip"><summary>Hinweis</summary>${edition.hints[ch.n - 1]}</details>`,
  );
  const previous = ch.tasks[index - 1];
  if (previous && (/b$/.test(label) || /in \d+[ab]/.test(prompt) || id === "c61-num6b")) {
    const details = document.createElement("details");
    details.innerHTML = `<summary>Aufgabe ${previous.label} nachlesen</summary>`;
    details.append(content(book, previous.body));
    const values = entry(previous.id).values || [];
    // A1 marking exercises append a private word index after the original fields.
    const written =
      /markieren|unterstreichen/i.test(previous.prompt) &&
      /^\d+(:[123])?(,\d+(:[123])?)*$/.test(values.at(-1))
        ? values.slice(0, -1)
        : values;
    const typed = written.filter(Boolean).join(" · ");
    if (typed) details.append(typed);
    article.append(details);
  }
  const body = content(book, task.body);
  if (id === "c1-num1") {
    const photo = body.querySelector("img");
    photo.onload = () => {
      for (const scene of body.querySelectorAll(".scene span"))
        scene.style.backgroundImage = "url(" + photo.src + ")";
    };
    body.innerHTML = [
      "____ sprechen Deutsch.",
      "Haben ____ Zeit?",
      "Hilfst ____ mir?",
      "____ ist Programmierer.",
    ]
      .map(
        (s, i) =>
          `<div class="scene"><span role="img" aria-label="${["Zwei Personen sprechen zusammen", "Zwei Männer im Gespräch", "Zwei Kinder sprechen miteinander", "Ein Mann zeigt auf eine andere Person"][i]}"></span><div>${s}</div></div>`,
      )
      .join("");
  }
  if (id === "c33-num1") {
    const clues = [
      "Die Vase steht ___ dem Tisch.",
      "Der Ball liegt ___ dem Tisch, direkt auf dem Boden.",
      "Der Stuhl steht rechts ___ dem Tisch.",
      "Die Lampe hängt ___ dem Tisch.",
      "Der Tisch steht ___ zwei Stühlen.",
      "Ich sitze ___ Tisch.",
      "Der Stuhl verdeckt die Tischbeine. Er steht ___ dem Tisch.",
      "Die Katze ist vom Tisch verdeckt. Sie sitzt ___ dem Tisch.",
    ];
    for (const clue of clues) {
      const row = document.createElement("p");
      row.textContent = clue;
      body.append(row);
    }
    task.key = ["auf – unter – neben – über – zwischen – am/an dem – vor – hinter"];
  }
  if (ultra()) {
    if (id === "ch43-en6") task.solution = "";
    task.printed = content(book, task.solution);
    task.key = [...task.printed.children]
      .map((el) => el.textContent.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    if (task.key.length) task.key[0] = task.key[0].replace(/^\d+[a-z]?(?:\/b)?\s+/, "");
  }
  const { key } = task;
  const { fields, answers, refresh, assess } = prepare(body, task);
  const canCheck = answers.length || assess;
  if (!key.length && !keyImage && !task.solution) {
    const cue = ultra()
      ? "Diese Aufgabe hat keine Buchlösung. Vergleiche deine Auswahl mit der Theorie."
      : id === "c76-num5b"
        ? "Formuliere deine Meinung und begründe sie. Die Aufgabe hat keine feste Lösung."
        : "Lies die Sätze zweimal laut. Kontrolliere beim zweiten Mal die Betonung.";
    article.insertAdjacentHTML("beforeend", '<p class="hint">' + cue + "</p>");
  }
  if (
    answers.some((s) => s.includes("…") || s.includes(",")) &&
    fields.some((f) => f.closest(".responses"))
  ) {
    article.insertAdjacentHTML(
      "beforeend",
      '<p class="hint">Mehrere Antworten pro Zeile mit Komma trennen.</p>',
    );
  }
  if (fields.some((f) => f.dataset.stem && f.dataset.stem.length > 1) && prompt.includes("Endung")) {
    article.insertAdjacentHTML(
      "beforeend",
      '<p class="hint">Nur die Endung oder das ganze Wort eingeben. Für keine Endung einen Strich (–) setzen.</p>',
    );
  }
  article.append(body);
  const hasKey = !!(key.length || keyImage || task.solution);
  article.insertAdjacentHTML(
    "beforeend",
    `
    <div class="feedback" aria-live="polite"></div>
    <div class="controls">
    ${canCheck ? '<button id="check">Prüfen</button>' : ""}
    ${hasKey ? `<button id="reveal" class="${canCheck ? "plain" : ""}">${canCheck ? "Lösung zeigen" : "Mit Lösung vergleichen"}</button>` : ""}
    <button class="plain" id="again">Neu üben</button></div>
    <section class="solution" hidden><small>Lösung · Übung ${label}</small></section>
    <div class="review" hidden><button id="mark">Als erledigt markieren</button></div>
    <div class="turn"></div>`,
  );
  const solution = $(".solution");
  if (keyImage) {
    const picture = document.createElement("button");
    picture.className = "zoom";
    const img = new Image();
    img.alt = "Lösung, Übung " + label;
    book.illustrate(img, keyImage + ".jpg");
    picture.append(img);
    solution.append(picture);
  }
  if (task.printed) solution.append(task.printed);
  else
    for (const [i, line] of key.entries()) {
      const p = document.createElement("p");
      const pieces = task.markup?.[i];
      if (pieces?.some((part) => part.underline)) {
        for (const part of pieces) {
          const span = document.createElement(part.underline ? "u" : "span");
          span.textContent = part.value;
          p.append(span);
        }
      } else p.textContent = line;
      solution.append(p);
    }
  const status = $(".feedback");
  const saved = entry(id);
  const next = ch.tasks[index + 1];
  const href = next
    ? ch.n + "/" + next.label
    : ch.tracks.length
      ? ch.n + "/audio"
      : ch.n === book.chapters.length
        ? "inhalt"
        : ch.n + 1;
  $(".turn").innerHTML =
    `<a href="#${ch.n}">Theorie</a><a href="#${href}">${next ? "Nächste Übung" : ch.tracks.length ? "Sprechtraining" : ch.n === book.chapters.length ? "Zum Inhalt" : "Nächstes Kapitel"} ${icon("arrow")}</a>`;
  function reflect(done) {
    $("aside .active").classList.toggle("done", done);
    $(".review").hidden = done || (hasKey && solution.hidden);
    if (done) status.textContent = "✓ Übung abgeschlossen";
  }
  function record(done, reviewed = false) {
    state.entries[id] = { done, reviewed, values: fields.map((f) => f.value) };
    save();
    reflect(done);
  }
  fields.forEach((f, i) => {
    f.value = saved.values?.[i] || "";
    f.oninput = () => {
      f.classList.remove("right", "wrong");
      f.removeAttribute("aria-invalid");
      status.textContent = "";
      record(false);
    };
    f.onkeydown = (e) => {
      if (e.key === "Enter" && f.tagName === "INPUT") {
        e.preventDefault();
        if (fields[i + 1]) fields[i + 1].focus();
        else ($("#check") || $("#reveal"))?.click();
      }
    };
  });
  if ($("#check"))
    $("#check").onclick = () => {
      const { score, total, first } = assess
        ? assess()
        : {
            score: check(fields, answers),
            total: fields.length,
            first: fields.find((f) => f.getAttribute("aria-invalid") === "true"),
          };
      status.textContent =
        score +
        " von " +
        total +
        " richtig." +
        (first && !assess ? " Prüfe Lücke " + (fields.indexOf(first) + 1) + "." : "");
      record(!first);
      if (!assess) refresh?.(first);
      if (first) {
        if (first.type !== "hidden") first.focus();
        say(status.textContent);
      }
    };
  if ($("#reveal"))
    $("#reveal").onclick = () => {
      solution.hidden = !solution.hidden;
      $("#reveal").textContent = solution.hidden ? "Lösung zeigen" : "Lösung ausblenden";
      reflect(!!solved(id));
      if (!solution.hidden) solution.scrollIntoView({ block: "nearest" });
    };
  $("#mark").onclick = () => {
    for (const field of fields) {
      field.classList.remove("wrong");
      field.removeAttribute("aria-invalid");
    }
    record(true, true);
    refresh?.();
  };
  $("#again").onclick = () => {
    if (
      (solved(id) || fields.some((f) => f.value)) &&
      !confirm("Antworten dieser Übung löschen und neu beginnen?")
    )
      return;
    delete state.entries[id];
    save();
    render();
  };
  reflect(!!saved.done);
  if (saved.done && answers.length && !saved.reviewed) check(fields, answers);
  refresh?.();
  if (saved.done && !saved.reviewed) assess?.();
}

function selfReview(article, id) {
  const field = document.createElement("textarea");
  field.rows = 3;
  field.placeholder = "Meine Notizen";
  field.value = entry(id).values?.[0] || "";
  const button = document.createElement("button");
  const update = () =>
    (button.textContent = solved(id) ? "✓ Erledigt · erneut üben" : "Als erledigt markieren");
  function change(done) {
    state.entries[id] = { done, values: [field.value] };
    save();
    update();
    $("aside .active")?.classList.toggle("done", done);
  }
  field.oninput = () => change(!!solved(id));
  button.onclick = () => change(!solved(id));
  update();
  article.append(field, button);
}

function partner(p) {
  main.innerHTML = `<div class="crumb"><a href="#inhalt">← Inhalt</a><small>${p.n ? "Partnerseite " + p.n : "Anhang"}</small></div>
    <article class="partner"><h2>${esc(p.title)}</h2></article>`;
  const article = $("article");
  const pages = content(book, p.pages, p.title.trim().toLowerCase() === "register");
  // Aktiv uses two whole pages. Ultraaktiv also has illustrations within each page.
  // Put the rotation on the image so the zoom dialog inherits it when cloning.
  if (p.n && !ultra()) pages.querySelectorAll(".zoom img")[1].classList.add("partner-reverse");
  article.append(pages);
  if (p.solution) {
    const details = document.createElement("details");
    details.innerHTML = "<summary>Lösung</summary>";
    details.append(content(book, p.solution));
    article.append(details);
  }
  if (p.n) selfReview(article, "p" + p.n);
}

document.addEventListener("click", (e) => {
  const image = e.target.closest(".zoom")?.querySelector("img");
  if (!image) return;
  const dialog = document.createElement("dialog");
  dialog.innerHTML = '<button autofocus aria-label="Schließen">×</button>';
  dialog.append(image.cloneNode());
  document.body.append(dialog);
  dialog.onclick = (ev) => {
    if (ev.target.tagName === "IMG") dialog.classList.toggle("large");
    else dialog.close();
  };
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
});

function player(root, tracks) {
  const panel = document.createElement("div");
  panel.className = "player";
  panel.innerHTML = `<small>Sprechtraining</small><div class="tracks"></div>
    <audio controls hidden preload="none"></audio>
    <span role="status"></span>`;
  const audio = panel.querySelector("audio");
  const status = panel.querySelector("span");
  let selection;
  for (const n of tracks) {
    const button = document.createElement("button");
    button.textContent = "▶  " + String(n).padStart(3, "0");
    button.onclick = async () => {
      selection = n;
      audio.pause();
      status.textContent = "Audio wird geladen …";
      panel.querySelectorAll("button").forEach((el) => el.classList.toggle("chosen", el === button));
      try {
        const response = await fetch((ultra() ? "ultra/audio/" : "audio/") + n + ".bin");
        if (!response.ok) throw Error();
        const data = await unseal(bookKey, await response.blob());
        if (!panel.isConnected || selection !== n) return;
        if (soundURL) URL.revokeObjectURL(soundURL);
        soundURL = URL.createObjectURL(new Blob([data], { type: "audio/mpeg" }));
        audio.src = soundURL;
        audio.hidden = false;
        status.textContent = "";
        try {
          await audio.play();
        } catch {
          status.textContent = "Zum Abspielen auf ▶ tippen.";
        }
      } catch {
        if (selection === n) {
          status.textContent = "Aufnahme nicht verfügbar. Bitte später erneut versuchen.";
          audio.hidden = true;
        }
      }
    };
    panel.querySelector(".tracks").append(button);
  }
  root.append(panel);
}

function speaking(ch, article) {
  player(article, ch.tracks);
  const transcript = content(book, ch.speaking);
  for (const row of transcript.querySelectorAll("tr")) {
    if (
      row.children.length !== 2 ||
      !row.lastElementChild.textContent.trim() ||
      row.textContent.includes("Beispiel")
    )
      continue;
    const answer = row.lastElementChild;
    const details = document.createElement("details");
    details.innerHTML = "<summary>Antwort</summary>";
    details.append(...answer.childNodes);
    answer.append(details);
  }
  if (ultra()) {
    // The second example in a block starts its answers. Some of the vocabulary
    // drills use another structure. Leave those complete for reading along.
    const blocks = [];
    for (const line of [...transcript.children]) {
      if (!blocks.length || line.matches(".noindent3b")) blocks.push([]);
      blocks.at(-1).push(line);
    }
    for (const lines of blocks) {
      const parts = lines.filter((line) => line.querySelector(".bi"));
      if (parts.length !== 3 || !parts[0].textContent.includes("Beispiel")) continue;
      const start = lines.indexOf(parts[2]);
      const details = document.createElement("details");
      details.innerHTML = "<summary>Antworten</summary>";
      parts[2].before(details);
      details.append(...lines.slice(start));
    }
  }
  article.append(transcript);
  selfReview(article, "s" + ch.n);
  article.insertAdjacentHTML(
    "beforeend",
    `<div class="turn"><a href="#inhalt">Inhalt</a>${ch.n < book.chapters.length ? `<a href="#${ch.n + 1}">Nächstes Kapitel ${icon("arrow")}</a>` : ""}</div>`,
  );
}

// A second punch restores the exercises the learner had already finished.
// Reopening a chapter completed entirely by hand keeps its answers as drafts.
function toggleChapter(ch) {
  const opening = complete(ch);
  const stamped = ch.tasks.some((t) => entry(t.id).stamped);
  for (const { id } of ch.tasks) {
    const previous = entry(id);
    if (!opening && !previous.done) {
      state.entries[id] = { done: true, stamped: true, reviewed: true, values: previous.values || [] };
    } else if (opening && (!stamped || previous.stamped)) {
      if (previous.values.some(Boolean)) state.entries[id] = { done: false, values: previous.values };
      else delete state.entries[id];
    }
  }
  save();
}

function ticket() {
  const dialog = document.createElement("dialog");
  dialog.className = "ticket";
  dialog.setAttribute("aria-labelledby", "ticket-title");
  dialog.innerHTML = `
    <div class="ticket-head">
      <small>Cheat-Modus &nbsp; · &nbsp; ${edition.range}</small>
      <button class="close" aria-label="Schließen" autofocus>×</button>
      <div class="row"><h2 id="ticket-title">Fahrkarte</h2><output aria-live="polite"></output></div>
      <p>Tippe auf ein Kapitel, um es abzuhaken oder wieder zu öffnen. Deine Antworten bleiben erhalten.</p>
      <label>${icon("search")}<input type="search" aria-label="Kapitel suchen" placeholder="Nummer oder Thema"></label>
    </div>
    <div class="stops"></div>`;
  const stops = dialog.querySelector(".stops");
  const input = dialog.querySelector("input");
  const current = Number(route().split("/")[0]);
  const changed = new Set();
  function totals() {
    dialog.querySelector("output").textContent =
      book.chapters.filter(complete).length + " / " + book.chapters.length + " Kapitel";
  }
  function show(button, ch) {
    const done = complete(ch);
    button.setAttribute("aria-pressed", String(done));
    button.innerHTML = `<small>${fmt(ch.n)}</small><span>${esc(ch.title)}</span><span class="tally">${count(ch)} / ${ch.tasks.length}</span><i aria-hidden="true">${done ? "★" : ""}</i>`;
  }
  function list() {
    stops.replaceChildren();
    const search = input.value.toLowerCase().trim();
    for (const ch of book.chapters) {
      if (![fmt(ch.n), ch.title, ch.example].join(" ").toLowerCase().includes(search)) continue;
      const button = document.createElement("button");
      button.dataset.chapter = ch.n;
      show(button, ch);
      button.onclick = () => {
        toggleChapter(ch);
        changed.add(ch.n);
        totals();
        show(button, ch);
      };
      stops.append(button);
    }
    if (!stops.childElementCount) stops.textContent = "Keine passenden Kapitel gefunden.";
    stops.scrollTop = 0;
  }
  input.oninput = list;
  totals();
  list();
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.onclose = () => {
    dialog.remove();
    if (!changed.size) return;
    if ($("#list")) {
      rememberList();
      overview();
      restoreList();
    } else if (changed.has(current) && !route().endsWith("/audio")) {
      lesson(book.chapters[current - 1], route().split("/")[1]);
    }
  };
  document.body.append(dialog);
  dialog.showModal();
  const here = stops.querySelector('[data-chapter="' + current + '"]');
  if (here) stops.scrollTop = here.offsetTop;
}
