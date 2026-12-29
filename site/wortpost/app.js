import {
  catalog,
  byID,
  clips,
  load,
  steps,
  fold,
  fmt,
  candidates,
  draft,
  empty,
  legacy,
  gap,
  tokens,
  blanks,
  source,
  escape as h,
} from "./catalog.js"
import { storePicture, storeBlob, url, soundName } from "./media.js"
import { wall } from "./wall.js"

const $ = (selector) => document.querySelector(selector)
const icons = {
  map: "M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17",
  keys: "M2 5h20v14H2zM5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M8 15h8",
  search: "M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0Zm-2 5.5 5.5 5.5",
  list: "M4 6h.5M4 12h.5M4 18h.5M9 6h12M9 12h12M9 18h12",
  check: "m4 12 5 5L20 6",
  close: "M5 5l14 14M19 5 5 19",
  arrow: "M3 12h18m-7-7 7 7-7 7",
  sound: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14",
  download: "M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5",
}
const icon = (name) =>
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="' +
  icons[name] +
  '"/></svg>'
document.querySelectorAll("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
const panel = $("#panel"),
  desk = $("#desk"),
  query = $("#query"),
  filter = $("#filter"),
  range = $("#range"),
  tray = $("#tray")
const storageKey = "wortpost-v2",
  pageSize = 48
let data = empty(),
  states = new Map(),
  rows = [],
  timer,
  unmount,
  player = new Audio(),
  undo,
  preview,
  helpKey,
  paint = 0
const state = (id) => states.get(id) || "open"
function notice(text) {
  const el = panel.open ? $("#msg") : $("#notice")
  el.hidden = false
  el.textContent = text
  clearTimeout(timer)
  timer = setTimeout(() => (el.hidden = true), 4200)
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
  } catch {
    notice("Speicher voll oder gesperrt. Bitte Stapel sichern.")
    return false
  }
  return true
}
function show(title, body, kind = "other") {
  stop()
  panel.dataset.kind = kind
  panel.innerHTML = `<div class="row"><h2 id="dialogtitle" tabindex="-1">${title}</h2>${kind === "start" ? "" : '<button class="close" aria-label="Schließen">' + icon("close") + "</button>"}</div><div id="msg" role="status" hidden></div>${body}`
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
  $("#dialogtitle").focus()
  if ($(".close")) $(".close").onclick = () => panel.close()
}
panel.oncancel = (e) => {
  if (panel.dataset.kind === "start") e.preventDefault()
}
panel.onclose = () => {
  if (!panel.open) {
    stop()
    preview = null
  }
}
function start(first = false) {
  const history = data.history
    .slice()
    .reverse()
    .map(
      ([at, id, action]) =>
        `<li><time>${new Date(at).toLocaleDateString("de-DE")}</time> ${h(byID.get(id).word)} · ${action}</li>`,
    )
    .join("")
  show(
    first ? "Willkommen bei Wortpost" : "Stapel &amp; Verlauf",
    `
 ${first ? `<img class="welcome" src="lotte.svg" alt=""><p>5.432 Wörter zum Entdecken. Wähle deine Wörter für heute und präge daraus eigene Briefmarken für Anki.</p>` : `<p>${data.deck.length} Marken · ${data.today.length} für heute · ${data.ignored.length} ignoriert</p>`}
 <div class="actions">
 ${first ? '<button class="primary" id="fresh">Neuen Stapel beginnen →</button>' : '<button class="primary" id="backup">Stapel mit Verlauf sichern</button>'}
 <button class="secondary" id="upload">Wortpost-Stapel öffnen (.apkg)</button>
 <input id="import" type="file" accept=".apkg" hidden>
 </div><small>Dein Fortschritt bleibt in diesem Browser. Die Sicherung enthält auch Entwürfe und ignorierte Wörter.</small>
 ${history ? '<ol class="log">' + history + "</ol>" : ""}`,
    first ? "start" : "manage",
  )
  if (first)
    $("#fresh").onclick = () => {
      data = empty()
      data.view = "map"
      panel.close()
      render()
      focusMap()
    }
  else $("#backup").onclick = download
  $("#upload").onclick = () => $("#import").click()
  $("#import").onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    $("#upload").disabled = true
    try {
      const { restore } = await import("./export.js")
      const { state: next, old } = await restore(file)
      if (!panel.open) return
      if (!first && !confirm(`${next.deck.length} Marken laden und den lokalen Stand ersetzen?`)) return
      if (old) alert("Älterer Stapel · Nur die enthaltenen Wörter lassen sich wiederherstellen.")
      data = next
      undo = null
      panel.close()
      render()
    } catch (err) {
      notice("Öffnen fehlgeschlagen. " + err.message)
    } finally {
      if ($("#upload")) $("#upload").disabled = false
      e.target.value = ""
    }
  }
}
function refresh() {
  states = new Map()
  for (const key of ["today", "ignored", "deck"]) for (const id of data[key]) states.set(id, key)
  const n = data.today.length
  $("#count").textContent = n
  $("#count").classList.toggle("has", !!n)
  document
    .querySelectorAll("[data-tab]")
    .forEach((b) => b.setAttribute("aria-current", data.tab === b.dataset.tab ? "page" : "false"))
  $("h1").innerHTML = {
    all: "Wörter <i>entdecken</i>",
    today: "Marken <i>prägen</i>",
    deck: "Meine <i>Sammlung</i>",
  }[data.tab]
  $(".tools").hidden = data.tab !== "all"
  const scope = catalog.slice(0, Number(data.range) || catalog.length)
  const counts = { open: 0, deck: 0, today: 0, ignored: 0 }
  for (const w of scope) counts[state(w.id)]++
  $("#progress").hidden = data.tab !== "all"
  $("#progress").innerHTML = `<div><b>${fmt(counts.deck)} von ${fmt(scope.length)}</b> geprägt</div>
 <div class="track">${["deck", "today", "ignored"].map((k) => `<i class="${k}" style="min-width:${counts[k] ? 3 : 0}px;width:${(100 * counts[k]) / scope.length}%"></i>`).join("")}</div>
 <span>${fmt(counts.open)} offen · ${counts.today} heute · ${fmt(counts.ignored)} ignoriert</span>`
  tray.hidden = data.tab !== "all" || !n
  tray.innerHTML = `<span>${n} ${n === 1 ? "Wort" : "Wörter"} für heute</span><button class="primary" id="start">Zur Werkstatt ${icon("arrow")}</button>`
  $("#start").onclick = () => go("today")
  return scope
}
function render(focus) {
  stop()
  paint++
  unmount?.()
  unmount = null
  const scope = refresh()
  if (data.tab === "all") collection(scope, focus)
  else if (data.tab === "today") workshop()
  else album()
  save()
}
function go(next) {
  data.tab = next
  render()
  focusMap()
  window.scrollTo(0, 0)
}
function change(id, action) {
  const current = state(id)
  if (current === "deck") return
  const target = action === current ? "open" : action
  undo = { id, current, index: data[current]?.indexOf(id) }
  if (current !== "open") data[current].splice(undo.index, 1)
  if (target !== "open") data[target].push(id)
  data.history.push([
    Date.now(),
    id,
    { open: current === "ignored" ? steps[3] : steps[1], ignored: steps[2], today: steps[0] }[target],
  ])
  if (!data.today.includes(data.active)) data.active = data.today[0] ?? null
  const old = rows.findIndex((w) => w.id === id)
  if (data.map && data.view === "map" && target === "ignored")
    data.map.id = (rows[old + 1] || rows[old - 1])?.id
  render(current === "open" && action === "today" && rows.length > 1 ? old + 1 : old)
  focusMap()
}
function focusMap() {
  if (data.tab === "all" && data.view === "map") $(".paperwall")?.focus({ preventScroll: true })
}
function reverse() {
  if (!undo) return
  const { id, current, index } = undo
  const now = state(id)
  if (now !== "open") data[now].splice(data[now].indexOf(id), 1)
  if (current !== "open") data[current].splice(index, 0, id)
  data.history.pop()
  if (!data.today.includes(data.active)) data.active = data.today[0] ?? null
  undo = null
  render()
  focusMap()
}
function noWords(message, action, fn) {
  desk.innerHTML =
    '<div id="empty"><p>' + message + '</p><button class="primary">' + action + "</button></div>"
  $("#empty button").onclick = fn
}
function collection(scope, focus) {
  query.value = data.query
  filter.value = data.filter
  range.value = data.range
  for (const mode of ["map", "list"]) $("#" + mode).setAttribute("aria-pressed", data.view === mode)
  const q = fold(data.query.trim())
  rows = scope.filter(
    (w) =>
      (!q || w.search.includes(q)) &&
      (data.filter === "alle" ||
        state(w.id) === data.filter ||
        (data.filter === "audio" && w.hasAudio) ||
        (data.filter === "starter" && w.image)),
  )
  rows.sort(
    (a, b) =>
      Number(state(a.id) === "ignored") - Number(state(b.id) === "ignored") ||
      (q ? Number(fold(b.key) === q) - Number(fold(a.key) === q) : 0),
  )
  $("#results").textContent = fmt(rows.length) + " Treffer"
  if (!rows.length)
    return noWords("Keine passenden Wörter.", "Filter löschen", () => {
      data.query = ""
      data.filter = "alle"
      data.range = "0"
      reset()
    })
  if (data.view === "map") {
    unmount = wall(desk, rows, state, change, (data.map ??= {}), data.history, save)
    return
  }
  const pages = Math.ceil(rows.length / pageSize)
  if (focus != null) data.page = Math.floor(Math.max(0, focus) / pageSize)
  data.page = Math.min(pages - 1, data.page)
  desk.innerHTML = `<div class="ledger">${rows
    .slice(data.page * pageSize, (data.page + 1) * pageSize)
    .map((w) => {
      const k = state(w.id)
      return `<div class="entry ${k}" data-id="${w.id}"><span class="rank">${String(w.rank).padStart(4, "0")}</span>
  <div class="term">${h(w.word)}${w.hasAudio ? icon("sound") : ""}</div>
  ${k === "deck" ? '<span class="done">✓ Geprägt</span>' : `<button class="pick" aria-label="${h(w.word)} für heute" aria-pressed="${k === "today"}">${k === "today" ? "✓ Heute" : "+ Heute"}</button><button class="ignore">${k === "ignored" ? "Zurückholen" : "Ignorieren"}</button>`}</div>`
    })
    .join("")}</div>
 <div class="pages"><button id="prev" ${!data.page ? "disabled" : ""}>← Zurück</button><span>${data.page + 1} / ${pages}</span><button id="nextpage" ${data.page + 1 >= pages ? "disabled" : ""}>Weiter →</button></div>`
  desk.querySelectorAll(".entry button").forEach(
    (b) =>
      (b.onclick = (e) => {
        const y = window.scrollY
        change(+b.parentNode.dataset.id, b.matches(".pick") ? "today" : "ignored")
        if (e.detail) window.scrollTo(0, y)
      }),
  )
  $("#prev").onclick = () => page(-1)
  $("#nextpage").onclick = () => page(1)
  if (focus != null) focusRow(focus % pageSize)
}
function focusRow(index) {
  const els = desk.querySelectorAll(".entry")
  const button = els[index]?.querySelector("button") || desk.querySelector(".pick")
  button?.focus({ preventScroll: true })
  button?.scrollIntoView({ block: "nearest" })
}
function page(dir) {
  data.page = Math.max(0, data.page + dir)
  render()
  desk.scrollIntoView()
  focusRow(0)
}
function reset() {
  data.map = { size: data.map?.size ?? 27 }
  data.page = 0
  render()
}
query.oninput =
  filter.onchange =
  range.onchange =
    () => {
      data.query = query.value
      data.filter = filter.value
      data.range = range.value
      reset()
    }
for (const mode of ["map", "list"])
  $("#" + mode).onclick = () => {
    data.view = mode
    render()
    focusMap()
  }
document.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => go(b.dataset.tab)))
$("#manage").onclick = () => start()
$("#credits").onclick = () => {
  const sources = (title, ids) => {
    const rows = ids
      .map((id) => data.drafts[id])
      .filter((d) => d && soundName(d))
      .map((d) => {
        const credit = d.sound ? h(d.credit) || "Eigene Datei" : source(clips.get(d.audio))
        return `<li><strong>${h(d.word)}</strong><br>${credit}</li>`
      })
    return rows.length ? `<h3>${title}</h3><ul class="log">${rows.join("")}</ul>` : ""
  }
  show(
    "Quellen",
    `<p>Die ersten 5.432 Einträge der <a href="https://shiberu.app/german-frequency-list">Shiberu German Word Frequency List 2026</a> von Shiberu, gekürzt auf die Grundformen in Rangfolge. <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p><p>Beispiele und Stimmen aus <a href="../echo/">Echo</a> und Tatoeba. Nur für nichtkommerzielle Übung.</p><p>Die Bilder der Startserie wurden mit KI illustriert.</p>
    ${sources("Meine Sammlung", data.deck)}${sources("Heute", data.today)}`,
  )
}

function stop() {
  player.onended = null
  player.pause()
  player = new Audio()
}
async function play(d, end) {
  stop()
  const audio = player
  try {
    audio.src = await url(soundName(d))
    if (audio !== player) return
    audio.playbackRate = d.speed
    audio.onended = () => {
      if (audio === player) end?.()
    }
    await audio.play()
  } catch {
    if (audio === player) notice("Ton nicht verfügbar. Aufnahme prüfen.")
  }
}
async function picture(element, key) {
  if (!key) return
  try {
    element.src = await url(key)
  } catch {
    notice("Bild nicht verfügbar. Bitte erneut auswählen.")
  }
}
function stamp(d, id) {
  return `<div class="slot" data-id="${id}"><button class="stamp"><span class="picture"><img loading="lazy" alt=""><span class="number">${fmt(byID.get(id).rank || 0)}</span></span><span class="copy"><span class="word">${h(d.word).replace(/^(der|die|das) /, "<i>$1</i> ")}</span><span class="meta">${h(d.type)}</span></span></button></div>`
}
function album() {
  if (!data.deck.length) return noWords("Noch keine Marke geprägt.", "Wörter wählen", () => go("all"))
  desk.innerHTML = `<div class="albumhead"><p>${data.deck.length} Marken · ${data.deck.length * 2} Lernkarten</p><button class="primary" id="export">Exportieren ${icon("download")}</button></div><div id="gallery">${data.deck
    .slice()
    .reverse()
    .map((id) => stamp(data.drafts[id], id))
    .join("")}</div>`
  $("#export").onclick = download
  desk.querySelectorAll(".slot").forEach((el) => {
    const id = +el.dataset.id
    picture(el.querySelector("img"), data.drafts[id].image)
    el.querySelector("button").onclick = () => openPreview(id)
  })
}
function showGap(d) {
  $("#blanks").innerHTML = tokens(d.de)
    .map(
      (token, i) => `<button aria-pressed="${d.hide.includes(i)}" data-index="${i}">${h(token[0])}</button>`,
    )
    .join("")
  $("#gap").textContent = gap(d)
}
function updateMint(d) {
  const missing = []
  if (
    !d.word.trim() ||
    !d.prompt.trim() ||
    !d.answer.trim() ||
    !d.ipa.trim() ||
    !d.type.trim() ||
    !d.form.trim()
  )
    missing.push("Wortangaben")
  if (!d.image) missing.push("Bild")
  if (!soundName(d)) missing.push("Aufnahme")
  if (!d.de.trim() || !d.hide.length) missing.push("Lückensatz")
  $("#missing").textContent = missing.length ? "Fehlt noch · " + missing.join(", ") : "Bereit · Text + Audio"
  $("#mint").disabled = !!missing.length
  $("#sample").disabled = !soundName(d)
  $("#play").disabled = !soundName(d)
  $("#liveword").textContent = d.word
  $("#liveform").textContent = d.form
}
const pending = new Map()
async function generate(id, kind, sentenceOnly = false) {
  const d = data.drafts[id],
    key = id + kind
  if (pending.has(key)) return
  const request = {
    lemma: byID.get(id).key,
    ...Object.fromEntries(
      ["word", "de", "ipa", "form", "type", "scene", "answer", "prompt"].map((k) => [k, d[k]]),
    ),
  }
  if (sentenceOnly) request.de = d.extra || d.de
  const fingerprint = () =>
    JSON.stringify(
      kind === "picture"
        ? [d.image, d.scene, d.word]
        : [d.word, d.type, d.ipa, d.form, d.prompt, d.answer, d.scene, d.de, d.extra, d.audio, d.sound],
    )
  const original = fingerprint()
  pending.set(key, true)
  render()
  try {
    const res = await fetch("./api/" + kind, {
      method: "POST",
      headers: { "X-Wortpost": "1", "Content-Type": "application/json" },
      body: JSON.stringify(request),
    })
    if (!res.ok) throw Error((await res.json().catch(() => ({}))).error || "Lokalen Wortpost-Server starten.")
    const result = kind === "picture" ? await storePicture(await res.blob()) : await res.json()
    if (data.drafts[id] !== d || state(id) === "deck" || fingerprint() !== original) {
      notice("Entwurf geändert. Deine Änderungen bleiben erhalten.")
      return
    }
    if (kind === "picture") d.image = result
    else {
      const { de, ...fields } = result
      if (!sentenceOnly) Object.assign(d, fields)
      if (soundName(d)) d.extra = de
      else {
        d.de = de
        d.hide = blanks(byID.get(id), de)
      }
    }
    save()
    notice(d.word + " · Vorschlag bereit")
  } catch (err) {
    notice(err.message)
  } finally {
    pending.delete(key)
    if (data.tab === "today" && data.active === id && !panel.open) render()
  }
}
function workshop() {
  if (!data.today.length)
    return noWords("Welche Wörter möchtest du heute prägen?", "Wörter wählen", () => go("all"))
  if (!data.today.includes(data.active)) data.active = data.today[0]
  const id = data.active,
    item = byID.get(id),
    d = (data.drafts[id] ??= draft(item))
  const choices = candidates(item)
  const input = (key, title, max = 180) =>
    `<label>${title}<input data-field="${key}" maxlength="${max}" value="${h(d[key])}"></label>`
  desk.innerHTML = `<div class="queue" aria-label="Heute">${data.today.map((n) => `<button data-id="${n}" aria-pressed="${id === n}">${h(byID.get(n).word)}${pending.has(n + "picture") || pending.has(n + "text") ? " …" : ""}</button>`).join("")}</div>
 <div class="work">
 <aside>
  <div class="proof stamp"><div id="art">${d.image ? '<img alt="">' : '<img class="ghost" src="lotte.svg" alt=""><p>Dein Motiv</p>'}</div><strong id="liveword"></strong><small id="liveform"></small></div>
  ${input("scene", "Bildidee", 400)}
  <div class="row"><button id="generate" class="secondary" ${pending.has(id + "picture") ? "disabled" : ""}>${pending.has(id + "picture") ? "Wird gezeichnet …" : "✷ Bild gestalten"}</button><button id="attach">Bild laden</button></div>
  <input id="picfile" type="file" accept="image/png,image/jpeg,image/webp" hidden>
 </aside>
 <section class="paper">
 <div class="sectionhead"><h2>Wort &amp; Form</h2><button class="secondary" id="suggest" ${pending.has(id + "text") ? "disabled" : ""}>${pending.has(id + "text") ? "Codex schreibt …" : "✷ Neuer Vorschlag"}</button></div>
 <div class="fields">${input("word", "Wort mit Artikel")}${input("ipa", "Lautschrift · IPA")}${input("type", "Wortart")}${input("form", "Plural oder Wendung")}${input("prompt", "Frage")}${input("answer", "Antwort")}</div>
 <div class="sectionhead"><h2>Satz &amp; Ton</h2><button id="play" class="secondary">${icon("sound")} Anhören</button></div>
 <div class="record"><select id="clip" aria-label="Beispiel mit Aufnahme"><option value="">${d.sound ? "Geladene Aufnahme" : "Aufnahme wählen"}</option>${choices.map((c) => `<option value="${c.audio}" ${c.audio === d.audio ? "selected" : ""}>${c.remote ? "↓ " : ""}${h(c.de)} · ${h(c.speaker)}</option>`).join("")}</select><select id="speed" aria-label="Tempo">${[0.6, 0.7, 0.8, 0.9, 1].map((s) => `<option value="${s}" ${s === d.speed ? "selected" : ""}>${s.toLocaleString("de-DE")}×</option>`).join("")}</select></div>
 <div class="sectionhead audiochoices"><button id="another" ${!choices.length || (choices.length === 1 && d.audio === choices[0].audio) ? "disabled" : ""}>↻ Andere Aufnahme (${choices.length})</button><button id="audiofilebtn">Ton laden</button><input id="audiofile" type="file" accept=".mp3,.ogg,.m4a,.wav" hidden></div>
 ${input("de", "Gesprochener Satz", 400)}
 <div id="recordingStatus" role="status">${soundName(d) ? "" : choices.length ? "Bitte eine Aufnahme wählen." : "Kein Treffer. Satz eingeben oder vorschlagen lassen, dann eine passende Aufnahme laden."}</div>
 ${d.sound && !d.credit.startsWith("Tatoeba · https://tatoeba.org/") ? `<details id="uploadSource"><summary>Quelle der Datei · optional</summary>${input("credit", "Quelle und Sprecher", 600)}</details>` : ""}
 <div class="masklabel">Lücke auswählen · Nach dem Hören</div><div id="blanks"></div><p id="gap"></p>
 ${input("extra", "Weiteres Beispiel ohne Ton · optional", 400)}
 <button class="secondary" id="sentence" ${pending.has(id + "text") ? "disabled" : ""}>✷ Nur Satz neu schreiben</button>
 <details><summary>Wie entstehen meine Karten?</summary><p>Wir suchen zuerst in Echo. Kurze, langsam gesprochene Sätze stehen vorn. ↓ lädt eine weitere menschliche Aufnahme von Tatoeba. Prüfe, ob sie zum Satz passt. Codex erstellt auf Wunsch ein weiteres Beispiel oder einen Satz für deine eigene Aufnahme. Prüfe Bedeutung, Grammatik und Aussprache.</p><p>✷ sendet die Wortangaben über deine lokale Codex-Anmeldung an das Modell. Es können Kosten entstehen. Die Stimme bleibt eine echte Aufnahme.</p></details>
 </section></div>
 <div class="finish"><button id="remove">Zurücklegen</button><span id="missing" role="status"></span><button class="secondary" id="sample">Vorschau</button><button id="mint" class="primary">Marke prägen ${icon("check")}</button></div>`
  if (d.image) picture($("#art img"), d.image)
  desk.querySelectorAll(".queue button").forEach(
    (b) =>
      (b.onclick = () => {
        data.active = +b.dataset.id
        render()
      }),
  )
  const active = $(".queue [aria-pressed=true]")
  $(".queue").scrollLeft = active.offsetLeft - $(".queue").offsetLeft - 10
  desk.querySelectorAll("[data-field]").forEach(
    (el) =>
      (el.oninput = () => {
        const key = el.dataset.field
        d[key] = el.value
        if (key === "de") {
          stop()
          d.sound = ""
          d.audio = 0
          d.credit = ""
          d.hide = blanks(item, d.de)
          $("#clip").value = ""
          $("#another").disabled = !choices.length
          $("#recordingStatus").textContent = "Satz geändert · Aufnahme neu zuordnen."
          $("#uploadSource")?.remove()
          showGap(d)
        }
        updateMint(d)
        save()
      }),
  )
  showGap(d)
  updateMint(d)
  $("#blanks").onclick = (e) => {
    const b = e.target.closest("button")
    if (!b) return
    const i = +b.dataset.index
    d.hide = d.hide.includes(i) ? d.hide.filter((n) => n !== i) : [...d.hide, i]
    b.setAttribute("aria-pressed", d.hide.includes(i))
    $("#gap").textContent = gap(d)
    updateMint(d)
    save()
  }
  $("#speed").onchange = (e) => {
    d.speed = Number(e.target.value)
    player.playbackRate = d.speed
    save()
  }
  async function use(c) {
    const revision = ++paint
    if (c.remote) {
      $("#another").disabled = true
      $("#recordingStatus").textContent = "Aufnahme wird geladen …"
      const original = d.de
      try {
        const response = await fetch("./api/voice", {
          method: "POST",
          headers: { "X-Wortpost": "1" },
          body: JSON.stringify({ number: c.audio }),
        })
        if (!response.ok) throw Error()
        const sound = await storeBlob(await response.blob(), "mp3")
        if (revision !== paint || d.de !== original) return
        d.sound = sound
        d.audio = 0
        d.credit =
          "Tatoeba · https://tatoeba.org/de/sentences/show/" +
          c.audio +
          " · " +
          c.author +
          " · https://creativecommons.org/licenses/by/2.0/fr/ · " +
          c.speaker +
          " · " +
          c.audioId +
          " · https://creativecommons.org/licenses/" +
          (c.license.includes("NC") ? "by-nc" : "by") +
          "/4.0/"
      } catch {
        if (revision === paint) {
          render()
          notice("Aufnahme nicht verfügbar. Bitte eine andere wählen.")
        }
        return
      }
    } else {
      d.audio = c.audio
      d.sound = ""
      d.credit = ""
    }
    d.de = c.de
    d.hide = blanks(item, d.de)
    render()
    play(d)
  }
  $("#clip").onchange = (e) => {
    const c = clips.get(+e.target.value)
    if (c) use(c)
    else render()
  }
  $("#another").onclick = () =>
    use(
      choices[
        (choices.findIndex((c) => c.audio === d.audio || (d.sound && c.de === d.de)) + 1) % choices.length
      ],
    )
  $("#play").onclick = () => play(d)
  $("#attach").onclick = () => $("#picfile").click()
  $("#picfile").onchange = async (e) => {
    const blob = e.target.files[0]
    if (!blob) return
    try {
      const img = await storePicture(blob)
      if (state(id) !== "deck") {
        d.image = img
        save()
        render()
      }
    } catch {
      notice("Bild konnte nicht geladen werden.")
    }
  }
  $("#audiofilebtn").onclick = () => $("#audiofile").click()
  $("#audiofile").onchange = async (e) => {
    const blob = e.target.files[0]
    if (!blob) return
    const ext = blob.name.split(".").pop().toLowerCase(),
      text = d.de
    if (!["wav", "mp3", "ogg", "m4a"].includes(ext) || blob.size > 12e6)
      return notice("MP3, WAV, OGG oder M4A bis 12 MB.")
    try {
      const ctx = new AudioContext()
      try {
        await ctx.decodeAudioData(await blob.arrayBuffer())
      } finally {
        await ctx.close()
      }
      const key = await storeBlob(blob, ext)
      if (text !== d.de || state(id) === "deck") return
      d.sound = key
      d.audio = 0
      d.credit = ""
      save()
      render()
      if (data.active === id) play(d)
    } catch {
      notice("Aufnahme nicht lesbar.")
    }
  }
  $("#generate").onclick = () => generate(id, "picture")
  $("#suggest").onclick = () => generate(id, "text")
  $("#sentence").onclick = () => generate(id, "text", true)
  $("#sample").onclick = () => openPreview(id)
  $("#remove").onclick = () => change(id, "today")
  $("#mint").onclick = () => {
    undo = null
    d.modified = Math.floor(Date.now() / 1000)
    const index = data.today.indexOf(id)
    data.today.splice(index, 1)
    data.active = data.today[index] ?? data.today[0] ?? null
    data.deck.push(id)
    data.history.push([Date.now(), id, steps[4]])
    if (!data.today.length) data.tab = "deck"
    render()
    notice("✷ " + d.word + " · Geprägt")
    window.scrollTo(0, 0)
  }
}
function openPreview(id, mode = 0, answer = false) {
  const d = data.drafts[id]
  preview = { id, mode, answer }
  const img = d.image ? '<img alt="">' : ""
  show(
    "Vorschau",
    `<div class="toggle"><button id="speak" aria-pressed="${!mode}">Text</button><button id="listen" aria-pressed="${!!mode}">Audio</button></div>
 <div id="card">${
   answer
     ? `${img}<p class="large">${h(d.answer)}</p><p class="ipa">${d.word === d.answer ? "" : h(d.word)} [${h(d.ipa)}]</p>
 <button class="sentence" id="replay">${icon("sound")} ${h(d.de)}</button><p>${h(d.extra)}</p><p class="details">${d.type === "Nomen" ? "Plural · " : ""}${h(d.form)}</p>`
     : mode
       ? `<button class="play" id="replay" aria-label="Erneut hören">${icon("sound")}</button><p class="large" id="hint" hidden></p>`
       : img + '<p class="large">' + h(d.prompt) + "</p>"
 }</div>
 <div class="actions"><button id="next" class="primary">${answer ? (mode ? "Fertig" : "Audio →") : "Antwort zeigen"}</button></div>`,
    "preview",
  )
  if ($("#card img")) picture($("#card img"), d.image)
  $("#speak").onclick = () => openPreview(id)
  $("#listen").onclick = () => openPreview(id, 1)
  $("#next").onclick = () =>
    answer ? (mode ? panel.close() : openPreview(id, 1)) : openPreview(id, mode, true)
  if ($("#replay"))
    $("#replay").onclick = () => {
      const hint = $("#hint")
      if (hint) hint.hidden = true
      play(d, () => {
        if (hint) {
          hint.textContent = gap(d)
          hint.hidden = false
        }
      })
    }
  if (mode && !answer) $("#replay").click()
}
async function download(e) {
  const b = e.currentTarget
  b.disabled = true
  const text = b.innerHTML
  b.textContent = "Wird verpackt …"
  try {
    data.exported = Math.max(Math.floor(Date.now() / 1000), (data.exported || 0) + 1)
    save()
    const snapshot = structuredClone(data)
    const { makeDeck } = await import("./export.js")
    const blob = await makeDeck(snapshot)
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = "Wortpost.apkg"
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    notice("Wortpost.apkg · " + snapshot.deck.length * 2 + " Lernkarten + Verlauf")
  } catch (err) {
    notice("Export fehlgeschlagen. " + err.message)
  } finally {
    b.innerHTML = text
    b.disabled = false
  }
}
function help() {
  show(
    "Tastenkürzel",
    [
      ["Suche", "/"],
      ["Wörter · Heute · Sammlung", "1 2 3"],
      ["Karte oder Liste", "M"],
      ["Navigieren", "← ↑ ↓ →"],
      ["Karte vergrößern oder verkleinern", "+ −"],
      ["100 Wörter springen", "PageUp PageDown"],
      ["Wort wählen", "Leertaste"],
      ["Ignorieren oder zurückholen", "I"],
      ["Rückgängig", "Z"],
      ["Werkstatt", "Enter"],
      ["Bild gestalten", "B"],
      ["Neuer Vorschlag", "N"],
      ["Nur Satz neu schreiben", "S"],
      ["Andere Aufnahme", "T"],
      ["Abspielen", "R"],
      ["Vorschau", "V"],
      ["Antwort zeigen", "Leertaste"],
      ["Marke prägen", "A"],
      ["Stapel sichern", "X"],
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
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing || e.defaultPrevented) return
  const k = e.key.toLowerCase(),
    el = e.target
  if (el.matches("input,textarea,select")) {
    if (el === query && ["arrowdown", "enter"].includes(k)) {
      e.preventDefault()
      if ($(".paperwall")) $(".paperwall").focus()
      else focusRow(0)
    }
    if (k === "escape") el.blur()
    return
  }
  if (e.repeat && !k.startsWith("arrow")) {
    e.preventDefault()
    return
  }
  if (panel.open) {
    if (panel.dataset.kind === "preview") {
      if (k === "r") $("#replay")?.click()
      else if (k.startsWith("arrow")) openPreview(preview.id, 1 - preview.mode)
      else if ((k === " " || k === "enter") && el.id === "dialogtitle") $("#next").click()
      else return
      e.preventDefault()
    }
    return
  }
  if (k === "?") {
    helpKey = e.code
    help()
  } else if (["1", "2", "3"].includes(k)) go(["all", "today", "deck"][+k - 1])
  else if (k === "x") download({ currentTarget: $("#manage") })
  else if (data.tab === "all") {
    const entry = el.closest(".entry"),
      id = Number(entry?.dataset.id)
    const pos = entry ? [...desk.querySelectorAll(".entry")].indexOf(entry) : -1
    if (k === "/") query.focus()
    else if (k === "m") $(data.view === "map" ? "#list" : "#map").click()
    else if (k === "z") reverse()
    else if (k === "i" && entry) change(id, "ignored")
    else if (
      k === "enter" &&
      data.today.length &&
      (entry || el === document.body || el.matches(".paperwall"))
    )
      go("today")
    else if (k === "pagedown" && data.view === "list") page(1)
    else if (k === "pageup" && data.view === "list") page(-1)
    else if (k === "arrowdown" || k === "arrowup") {
      if ($(".paperwall")) $(".paperwall").focus()
      else {
        const dir = k === "arrowup" ? -1 : 1
        const buttons = [...desk.querySelectorAll(".entry")]
        let i = pos < 0 ? 0 : pos + dir
        while (buttons[i] && !buttons[i].querySelector(".pick")) i += dir
        if (buttons[i]) focusRow(i)
        else if (dir < 0 ? data.page > 0 : (data.page + 1) * pageSize < rows.length) page(dir)
      }
    } else return
  } else if (data.tab === "today" && data.today.length) {
    const key = {
      a: "#mint",
      v: "#sample",
      r: "#play",
      b: "#generate",
      n: "#suggest",
      s: "#sentence",
      t: "#another",
    }
    if (key[k]) $(key[k]).click()
    else if (k === "arrowright" || k === "arrowleft") {
      const n = data.today.length
      data.active = data.today[(data.today.indexOf(data.active) + (k === "arrowright" ? 1 : n - 1)) % n]
      render()
    } else return
  } else return
  e.preventDefault()
})
document.addEventListener("keyup", (e) => {
  if (helpKey === e.code && panel.open && panel.dataset.kind === "help") {
    panel.close()
    helpKey = null
  }
})
async function init() {
  await load()
  let fresh = false
  try {
    const raw = localStorage.getItem(storageKey)
    const old = localStorage.getItem("wortpost-v1")
    if (raw) data = (await import("./export.js")).validate(JSON.parse(raw))
    else if (old) data = legacy(JSON.parse(old))
    else fresh = true
  } catch {
    start(true)
    notice("Lokaler Stand nicht lesbar. Bitte Sicherung öffnen.")
    return
  }
  if (fresh) {
    start(true)
    return
  }
  render()
}
init().catch((err) => {
  console.error(err)
  desk.textContent = "Wortliste nicht verfügbar. Seite neu laden."
})
