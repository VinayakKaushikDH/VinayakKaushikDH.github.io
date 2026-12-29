import { words as starter } from "./words.js"

export const catalog = []
export const byID = new Map()
export const clips = new Map()
const matches = new Map()
export const stripArticle = (word) => word.replace(/^(der|die|das) /, "")
export const fold = (word) =>
  word.toLowerCase().replaceAll("ä", "ae").replaceAll("ö", "oe").replaceAll("ü", "ue").replaceAll("ß", "ss")
export const escape = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
export const fmt = (n) => n.toLocaleString("de-DE")
export const steps = [
  "ausgewählt",
  "entfernt",
  "ignoriert",
  "zurückgeholt",
  "geprägt",
  "geändert",
  "importiert",
  "gelöscht",
]
export function source(clip) {
  if (!clip) return ""
  const licence = clip.license.includes("NC") ? "by-nc" : "by"
  return `Text · <a href="https://tatoeba.org/de/sentences/show/${clip.audio}">${escape(clip.author)}</a> (<a href="https://creativecommons.org/licenses/by/2.0/fr/">CC BY 2.0 FR</a>)<br>Ton · <a href="https://tatoeba.org/de/user/profile/${encodeURIComponent(clip.speaker)}">${escape(clip.speaker)}</a> · ${clip.audioId} (<a href="https://creativecommons.org/licenses/${licence}/4.0/">${clip.license}</a>)`
}

async function get(url) {
  const r = await fetch(url)
  if (!r.ok) throw Error(url)
  return r
}
export async function load() {
  const [list, tsv, dictionary] = await Promise.all([
    get("frequency.txt").then((r) => r.text()),
    get("../echo/a1.tsv").then((r) => r.text()),
    get("glossary.tsv").then((r) => r.text()),
  ])
  const entries = tsv
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => {
      const [id, , de, , ms, , speaker, license, audioId, author] = line.split("\t")
      return { audio: +id, de, ms: +ms, speaker, license, audioId, author }
    })
  if (["127.0.0.1", "localhost"].includes(location.hostname)) {
    const r = await fetch("./api/sentences", {
      method: "POST",
      headers: { "X-Wortpost": "1" },
      body: "{}",
    }).catch(() => null)
    if (r?.ok) {
      for (const line of (await r.text()).split("\n")) {
        const [id, de, author, audioId, speaker, license] = line.split("\t")
        if (!license) continue
        entries.push({ audio: +id, de, author, audioId, speaker, license, remote: true })
      }
    }
  }
  for (const clip of entries) {
    const { de, id = clip.audio } = clip
    clips.set(+id, clip)
    for (const token of new Set(de.toLowerCase().match(/[\p{L}]+/gu) || [])) {
      if (!matches.has(token)) matches.set(token, [])
      matches.get(token).push(clip)
    }
  }
  // Prefer short, unhurried recordings. The starter selection remains first.
  for (const group of matches.values()) group.sort((a, b) => score(a) - score(b))
  const glossary = new Map(
    dictionary
      .trim()
      .split("\n")
      .map((row) => {
        const [original, pos, gloss, correction] = row.split("\t")
        return [original, { pos, gloss, correction }]
      }),
  )
  const prepared = new Map(starter.map((w) => [stripArticle(w.word), w]))
  const add = (w, rank, original = "") => {
    const key = stripArticle(w.word)
    const candidates = matches.get(key.toLowerCase()) || []
    const item = {
      ...w,
      ...glossary.get(original),
      rank,
      key,
      hasAudio: !!w.audio || !!candidates.length,
      search: fold(w.word + " " + (w.form || "") + " " + original),
    }
    if (rank) catalog.push(item)
    byID.set(w.id, item)
  }
  list
    .trimEnd()
    .split("\n")
    .forEach((word, index) => {
      const entry = glossary.get(word)
      if (!entry) throw Error("Wörterbuch unvollständig")
      add(prepared.get(word) || { id: 100001 + index, word: entry.correction || word }, index + 1, word)
      prepared.delete(word)
    })
  for (const w of prepared.values()) add(w, null)
}
function score(c) {
  const length = c.de.split(" ").length
  return Math.abs(length - 5) + (c.remote ? 20 : Math.max(0, (length * 1000) / c.ms - 2.6) * 2)
}
export function candidates(item) {
  const group = matches.get(item.key.toLowerCase()) || []
  return item.audio ? [clips.get(item.audio), ...group.filter((c) => c.audio !== item.audio)] : group
}
export function tokens(sentence) {
  return [...sentence.matchAll(/[\p{L}\p{M}\d]+/gu)]
}
export function blanks(item, de) {
  const target = item.key.toLowerCase()
  const terms =
    target === "aufstehen"
      ? ["stehe", "stehen", "stehst", "steht", "auf", "aufstehen"]
      : target.split(/[^\p{L}]+/u)
  const found = tokens(de).flatMap((t, i) => (terms.includes(t[0].toLowerCase()) ? [i] : []))
  return found.length === tokens(de).length && found.length > 1 ? found.slice(-1) : found
}
export function gap(d) {
  let i = 0
  return d.de.replace(/[\p{L}\p{M}\d]+/gu, (t) => (d.hide.includes(i++) ? "_____" : t))
}
export function distinctExample(de, extra) {
  const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")
  return norm(de) === norm(extra) ? "" : extra
}
export function draft(item) {
  const c = candidates(item).find((c) => !c.remote)
  const de = c?.de || ""
  return {
    word: item.word,
    ipa: item.ipa || "",
    form: item.form || "",
    type: item.type || "",
    prompt: item.prompt || "",
    answer: item.answer || item.word,
    scene: "",
    de,
    hide: blanks(item, de),
    audio: c?.audio || 0,
    image: item.image || "",
    sound: "",
    credit: "",
    speed: 0.8,
    extra: "",
  }
}
export function empty() {
  return {
    version: 2,
    today: [],
    ignored: [],
    deck: [],
    drafts: {},
    history: [],
    active: null,
    tab: "all",
    view: "list",
    query: "",
    filter: "alle",
    range: "0",
    page: 0,
  }
}
export function legacy(old) {
  const state = empty()
  for (const key of ["deck", "today", "ignored"]) {
    for (const id of old[key] || []) {
      if (!Number.isInteger(id) || id < 0 || id >= starter.length) throw Error("Fremde Wortnummer.")
      state[key].push(id)
      if (key === "deck") state.drafts[id] = draft(byID.get(id))
      state.history.push([Date.now(), id, "importiert", key])
    }
  }
  return state
}
