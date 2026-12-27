import { words } from "./words.js"

const $ = (selector) => document.querySelector(selector)
const icons = {
  keys: "M2 5h20v14H2zM5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M8 15h8",
  search: "M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0Zm-2 5.5 5.5 5.5",
  down: "M5 9l7 7 7-7",
  filter:
    "M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  list: "M4 6h.5M4 12h.5M4 18h.5M9 6h12M9 12h12M9 18h12",
  plus: "M5 12h14M12 5v14",
  check: "m4 12 5 5L20 6",
  close: "M5 5l14 14M19 5 5 19",
  more: "M5 12h.4m6.4 0h.4m6.4 0h.4",
  arrow: "M3 12h18m-7-7 7 7-7 7",
  sound: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14",
  download: "M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5",
}
const icon = (name) =>
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="' +
  (name === "more" ? 3 : 1.9) +
  '"><path d="' +
  icons[name] +
  '"/></svg>'
document.querySelectorAll("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
const gallery = $("#gallery"),
  query = $("#query"),
  panel = $("#panel"),
  tray = $("#tray"),
  type = $("#type select"),
  status = $("#status select")
const storageKey = "wortpost-v1"
let data = { today: [], deck: [], ignored: [], view: "grid" }
try {
  Object.assign(data, JSON.parse(localStorage.getItem(storageKey)))
} catch {
  $("#notice").hidden = false
  $("#notice").textContent = "Speicher nicht verfügbar. Änderungen gelten nur für diese Sitzung."
}
let tab = "all",
  undo,
  timer,
  player = new Audio()
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
  } catch {
    notice("Änderungen gelten nur für diese Sitzung.")
  }
}
const notice = (message) => {
  clearTimeout(timer)
  $("#notice").textContent = message
  $("#notice").hidden = false
  timer = setTimeout(() => ($("#notice").hidden = true), 2400)
}
const inDeck = (id) => data.deck.includes(id)
const chosen = (id) => data.today.includes(id)
const ignored = (id) => data.ignored.includes(id)
const normalize = (s) =>
  s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
function entries() {
  const entries = tab === "all" ? words : data[tab].map((id) => words[id])
  return entries.filter(
    (w) =>
      (tab !== "all" ||
        [!ignored(w.id) && !inDeck(w.id), chosen(w.id), inDeck(w.id), ignored(w.id), true][
          status.selectedIndex
        ]) &&
      (!type.selectedIndex || type.value === w.type) &&
      normalize(w.word + " " + w.form).includes(normalize(query.value.trim())),
  )
}
function stamp(w) {
  const { word, id, type, image } = w
  const selected = chosen(id),
    active = selected || inDeck(id)
  const name = word.replace(/^(der|die|das) /, "<i>$1</i> ")
  return `<div class="slot ${active ? "chosen" : ""}" data-id="${id}">
    <button class="stamp" aria-label="${word} · ${inDeck(id) ? "Ansehen" : ignored(id) ? "Wiederherstellen" : selected ? "Aus Heute entfernen" : "Für heute wählen"}" aria-pressed="${active}">
      <span class="picture"><img src="${image}" alt="">
        <span class="number ${[1, 2, 3, 5, 10, 11, 13, 15].includes(id) ? "dark" : ""}">${String(id + 1).padStart(2, "0")}</span>
      </span>
      <span class="copy"><span class="word">${name}</span><span class="meta">${type} · A1</span>
      <span class="plus">${icon(active ? "check" : "plus")}</span></span>
    </button>
    ${active ? '<img class="postmark" alt="" src="mark.svg">' : ""}
    <button class="more" aria-label="Optionen für ${word}">${icon("more")}</button>
  </div>`
}
function render(focus) {
  document
    .querySelectorAll("[data-tab]")
    .forEach((el) => el.setAttribute("aria-current", tab === el.dataset.tab ? "page" : "false"))
  const n = data.today.length,
    deck = tab === "deck"
  $("#count").textContent = n
  $("#count").classList.toggle("has", !!n)
  $("h1").innerHTML = { all: "Wörter <i>sammeln</i>", today: "Für <i>heute</i>", deck: "Mein <i>Stapel</i>" }[
    tab
  ]
  $("#status").hidden = tab !== "all"
  for (const picker of [status, type])
    picker.parentNode.querySelector("span:not([data-icon])").textContent = picker.value
  const rows = entries()
  $("#results").textContent = rows.length + (rows.length === 1 ? " Wort" : " Wörter")
  gallery.className = data.view
  for (const mode of ["grid", "list"]) $("#" + mode).setAttribute("aria-pressed", mode === data.view)
  gallery.innerHTML = rows.map(stamp).join("")
  $("#empty").hidden = !!rows.length
  const blank = tab !== "all" && !data[tab].length
  $("#empty").innerHTML =
    "<p>" +
    (blank
      ? deck
        ? "Dein Stapel ist noch leer."
        : "Für heute ist noch nichts ausgewählt."
      : "Keine passenden Wörter.") +
    '</p><button class="primary">' +
    (blank ? "Wörter sammeln" : "Filter löschen") +
    "</button>"
  $("#empty button").onclick = () => go(blank ? "all" : tab)
  tray.hidden = !(deck ? data.deck.length : n)
  tray.innerHTML = deck
    ? `<span>${data.deck.length * 2} Karten</span><button class="primary" id="export">Exportieren ${icon("download")}</button>`
    : `<button id="review">Heute · ${n} ${n === 1 ? "Wort" : "Wörter"}</button><button class="primary" id="start">Karten erstellen ${icon("arrow")}</button>`
  if (focus != null)
    gallery.querySelectorAll(".stamp")[Math.min(focus, rows.length - 1)]?.focus({ preventScroll: true })
}
function go(next) {
  tab = next
  query.value = ""
  type.selectedIndex = status.selectedIndex = 0
  render()
  window.scrollTo(0, 0)
}
function change(id, action, focus) {
  undo = structuredClone(data)
  for (const key of ["today", "deck", "ignored"]) data[key] = data[key].filter((x) => x !== id)
  if (action) data[action].push(id)
  save()
  render(focus)
}
for (const v of ["Alle Wortarten", ...new Set(words.map((w) => w.type))]) type.add(new Option(v, v))
for (const v of ["Offen", "Heute", "Im Stapel", "Ignoriert", "Alle Wörter"]) status.add(new Option(v, v))
query.oninput = type.onchange = status.onchange = () => render()
document.querySelectorAll("[data-tab]").forEach((el) => (el.onclick = () => go(el.dataset.tab)))
for (const mode of ["grid", "list"])
  $("#" + mode).onclick = () => {
    data.view = mode
    save()
    render()
  }
gallery.onclick = (e) => {
  const slot = e.target.closest(".slot")
  if (!slot) return
  const id = +slot.dataset.id
  if (e.target.closest(".more")) options(id)
  else if (inDeck(id)) preview(id)
  else
    change(
      id,
      chosen(id) || ignored(id) ? null : "today",
      e.detail ? null : [...gallery.children].indexOf(slot),
    )
}
render()

async function loadRecordings() {
  const response = await fetch("../echo/a1.tsv")
  if (!response.ok) throw Error("Aufnahmen nicht verfügbar")
  const text = await response.text()
  const selected = new Map(words.map((w) => [w.audio, w]))
  for (const line of text.split("\n")) {
    const [id, , de, , , , speaker, license, audioId, author] = line.split("\t")
    const w = selected.get(+id)
    if (w) Object.assign(w, { de, speaker, license, audioId, author })
  }
}
let recordings = loadRecordings().catch(() => null)
const source = (w) =>
  `Text · <a href="https://tatoeba.org/de/sentences/show/${w.audio}">${w.author}</a> (<a href="https://creativecommons.org/licenses/by/2.0/fr/">CC BY 2.0 FR</a>)<br>Ton · <a href="https://tatoeba.org/de/user/profile/${w.speaker}">${w.speaker}</a> · ${w.audioId} (<a href="https://creativecommons.org/licenses/${w.license.includes("NC") ? "by-nc" : "by"}/4.0/">${w.license}</a>)`
let current, mode, revealed, seen
function show(title, html, kind) {
  player.pause()
  panel.dataset.kind = kind
  panel.innerHTML = `<div class="row"><h2 id="dialogtitle" tabindex="-1">${title}</h2><button class="close" aria-label="Schließen">${icon("close")}</button></div>${html}`
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
  $("#dialogtitle").focus({ preventScroll: true })
  $(".close").onclick = () => panel.close()
}
panel.onclose = () => {
  if (!panel.open) player.pause()
}
function help() {
  show(
    "Tastenkürzel",
    [
      ["Suche", "/"],
      ["Sammlung · Heute · Stapel", "1 2 3"],
      ["Wortart · Status", "F T"],
      ["Navigieren", "← ↑ ↓ →"],
      ["Auswählen oder entfernen", "Leertaste"],
      ["Optionen", "O"],
      ["Ignorieren oder zurückholen", "I"],
      ["Rückgängig", "Z"],
      ["Karten erstellen", "Enter"],
      ["Karte wechseln", "← →"],
      ["Antwort zeigen", "Leertaste"],
      ["Satz anhören", "R"],
      ["Paar aufnehmen", "A"],
      ["Später", "S"],
      ["Stapel exportieren", "X"],
      ["Schließen", "Esc"],
    ]
      .map(
        ([label, key]) =>
          `<div class="shortcut">${label}<span>${key
            .split(" ")
            .map((k) => "<kbd>" + k + "</kbd>")
            .join(" ")}</span></div>`,
      )
      .join(""),
    "help",
  )
}
$("#help").onclick = help
$("#credits").onclick = () =>
  show(
    "Quellen",
    `<p>16 illustrierte Wörter für Deutsch A1. Die Bilder wurden für Wortpost mit KI erstellt. Die Auswahl und dein Stapel bleiben in diesem Browser.</p><p>Die Aufnahmen aus <a href="../echo/">Echo</a> stammen von Tatoeba. Einige sind nur für nichtkommerzielle Zwecke freigegeben.</p>${words.map((w) => (w.de ? `<details><summary>${w.word}</summary>${source(w)}</details>` : "")).join("")}`,
    "credits",
  )
function play(w) {
  player.pause()
  player = new Audio(w.src)
  const track = player
  track.play().catch(() => {
    if (player === track && panel.open && $("#card") && !$("#card [role=alert]"))
      $("#card").insertAdjacentHTML(
        "beforeend",
        '<p role="alert">Ton nicht verfügbar. Bitte erneut versuchen.</p>',
      )
  })
}
function options(id) {
  const w = words[id],
    pos = data.today.indexOf(id)
  show(
    w.word,
    `<div class="actions">
    <button class="primary" id="peek">Vorschau</button>
    ${
      !inDeck(id)
        ? `<button class="secondary" id="pick">${chosen(id) ? "Aus Heute entfernen" : "Für heute wählen"}</button>
    <button class="secondary" id="hide">${ignored(id) ? "Wiederherstellen" : "Ignorieren"}</button>`
        : ""
    }
    ${pos >= 0 && data.today.length > 1 ? `<div class="row"><button id="up" ${pos === 0 ? "disabled" : ""}>↑ Früher</button><button id="down" ${pos === data.today.length - 1 ? "disabled" : ""}>↓ Später</button></div>` : ""}
    </div>`,
    "options",
  )
  $("#peek").onclick = () => preview(id)
  if ($("#pick"))
    $("#pick").onclick = () => {
      panel.close()
      change(id, chosen(id) ? null : "today")
    }
  if ($("#hide"))
    $("#hide").onclick = () => {
      panel.close()
      change(id, ignored(id) ? null : "ignored")
    }
  function move(delta) {
    undo = structuredClone(data)
    data.today.splice(pos, 1)
    data.today.splice(pos + delta, 0, id)
    panel.close()
    save()
    render(pos + delta)
  }
  if ($("#up")) $("#up").onclick = () => move(-1)
  if ($("#down")) $("#down").onclick = () => move(1)
}
function preview(id) {
  current = words[id]
  if (!current.de) {
    notice("Aufnahmen werden geladen. Bitte erneut versuchen.")
    recordings = loadRecordings().catch(() => null)
    return
  }
  seen = new Set()
  display(0)
}
function display(direction, answer = false) {
  mode = direction
  revealed = answer
  const w = current,
    queue = chosen(w.id)
  if (answer) seen.add(mode)
  const img = `<img alt="" src="${w.image}">`
  const finish = seen.size === 2
  const title = queue ? "Heute · " + (data.today.indexOf(w.id) + 1) + " von " + data.today.length : "Vorschau"
  show(
    title,
    `<div class="toggle">
      <button id="speak" aria-pressed="${!mode}">Sprechen ${seen.has(0) ? "✓" : ""}</button>
      <button id="listen" aria-pressed="${!!mode}">Verstehen ${seen.has(1) ? "✓" : ""}</button>
    </div><div id="card">
    ${
      answer
        ? `${img}<p class="large">${w.answer}</p><p class="ipa">${w.word === w.answer ? "" : w.word + " "}[${w.ipa}]</p>
      <button class="sentence" id="play">${icon("sound")}${w.de}</button>
      <p class="details">${w.type === "Nomen" ? "Plural · " : ""}${w.form}</p>`
        : mode
          ? `<button class="play" id="play" aria-label="Erneut hören">${icon("sound")}</button><p>Noch einmal hören</p>`
          : img + `<p class="large">${w.prompt}</p>`
    }
    </div>
    <div class="actions"><button class="primary" id="next">${!answer ? "Antwort zeigen" : !finish ? (mode ? "Sprechen" : "Verstehen") : queue ? "Beide Karten aufnehmen" : "Fertig"} ${icon("arrow")}</button>
      ${queue ? '<button id="later">Für später aufheben</button>' : ""}</div>
    ${answer ? "<details><summary>Quellen</summary>" + source(w) + "</details>" : ""}`,
    "preview",
  )
  $("#speak").onclick = () => display(0)
  $("#listen").onclick = () => display(1)
  if ($("#play")) $("#play").onclick = () => play(w)
  if (mode && !answer) play(w)
  $("#next").onclick = () => {
    if (!answer) display(direction, true)
    else if (!finish) display(1 - direction)
    else if (queue) advance("deck")
    else panel.close()
  }
  if ($("#later")) $("#later").onclick = () => advance(null)
}
function advance(action) {
  change(current.id, action)
  if (data.today.length) preview(data.today[0])
  else {
    panel.close()
    if (action) go("deck")
    notice(action ? "Beide Karten im Stapel" : "Zurück in der Sammlung")
  }
}
tray.onclick = (e) => {
  if (e.target.closest("#review")) go("today")
  if (e.target.closest("#start")) preview(data.today[0])
  if (e.target.closest("#export")) exportDeck()
}
let helpKey
document.addEventListener("keydown", (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey || e.isComposing) return
  const key = e.key.toLowerCase(),
    target = e.target
  if (target === query) {
    if (key === "escape") {
      query.value = ""
      render()
      query.blur()
    }
    if (key === "arrowdown" || key === "enter") {
      e.preventDefault()
      gallery.querySelector(".stamp")?.focus()
    }
    return
  }
  if (target.tagName === "SELECT") {
    if (key === "escape") target.blur()
    return
  }
  const arrow = ["arrowright", "arrowleft", "arrowup", "arrowdown"].indexOf(key)
  if (e.repeat && arrow < 0) {
    e.preventDefault()
    return
  }
  if (panel.open) {
    if (panel.dataset.kind === "preview") {
      if (arrow === 0 || arrow === 1) display(1 - mode)
      else if (key === "r") $("#play")?.click()
      else if (key === "s") $("#later")?.click()
      else if (key === "a" && seen.size === 2 && revealed) $("#next").click()
      else if (((key === " " && !revealed) || key === "enter") && target.id === "dialogtitle")
        $("#next").click()
      else return
      e.preventDefault()
    }
    return
  }
  const slots = [...gallery.children],
    pos = slots.indexOf(target.closest(".slot"))
  const id = pos < 0 ? null : +slots[pos].dataset.id
  if (key === "?") {
    helpKey = e.code
    help()
  } else if (key === "/") query.focus()
  else if (["1", "2", "3"].includes(key)) go(["all", "today", "deck"][Number(key) - 1])
  else if (key === "z" && undo) {
    data = undo
    undo = null
    save()
    render(pos)
    notice("Rückgängig gemacht")
  } else if (key === "o" && id != null) options(id)
  else if (key === "x" && tab === "deck" && data.deck.length) $("#export").click()
  else if (key === "i" && id != null && !inDeck(id)) change(id, ignored(id) ? null : "ignored", pos)
  else if (key === "f" || (key === "t" && tab === "all")) {
    const select = key === "f" ? type : status
    select.focus()
    select.showPicker?.()
  } else if (arrow >= 0 && slots.length) {
    const cols = getComputedStyle(gallery).gridTemplateColumns.split(" ").length
    const next = pos < 0 ? 0 : Math.min(slots.length - 1, Math.max(0, pos + [1, -1, -cols, cols][arrow]))
    slots[next].querySelector(".stamp").focus()
  } else if (
    key === "enter" &&
    data.today.length &&
    (target === document.body || (target.matches(".stamp") && !inDeck(id)))
  )
    preview(data.today[0])
  else return
  e.preventDefault()
})
document.addEventListener("keyup", (e) => {
  if ((e.key === "?" || e.code === helpKey) && panel.open && panel.dataset.kind === "help") panel.close()
})
async function exportDeck() {
  const button = $("#export")
  const deck = data.deck.map((id) => words[id])
  button.disabled = true
  button.textContent = "Wird verpackt …"
  try {
    await recordings
    const { makeDeck } = await import("./export.js")
    const blob = await makeDeck(deck, source)
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "Wortpost.apkg"
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
    notice("Wortpost.apkg · " + deck.length * 2 + " Karten")
  } catch (error) {
    console.error(error)
    notice("Export fehlgeschlagen. Bitte erneut versuchen.")
  } finally {
    button.disabled = false
    button.innerHTML = "Exportieren " + icon("download")
  }
}
