import { styles } from "./styles.js"
import { sqlite, gunzipSync, zipSync, unzipSync } from "./export-libs.mjs"
import {
  wordOnly,
  distinctExample,
  byID,
  clips,
  source,
  escape as html,
  gap,
  legacy,
  steps,
  draft,
  catalog,
} from "./catalog.js"
import { isLocal, file, storeBlob, soundName, compactPicture, pictureBudget } from "./media.js"
const version = 1798574470
const encoder = new TextEncoder()
const decoder = new TextDecoder()
const bytes = async (name) => new Uint8Array(await (await file(name)).arrayBuffer())
const database = async (data) => {
  const SQL = await sqlite({ wasmBinary: gunzipSync(await bytes("sqlite.gz")) })
  return new SQL.Database(data)
}
function pack(obj) {
  const bytes = encoder.encode(JSON.stringify(obj))
  let bin = ""
  for (let i = 0; i < bytes.length; i += 16000) bin += String.fromCharCode(...bytes.subarray(i, i + 16000))
  return "WP2." + btoa(bin)
}
export async function makeDeck(state) {
  const db = await database(gunzipSync(await bytes("template.gz")))
  const media = {},
    files = {},
    stored = new Map()
  const included = new Set()
  async function add(key) {
    if (stored.has(key)) return stored.get(key)
    let name = isLocal(key) ? key : "wortpost-" + key.split("/").pop().replace(".webp", "-1.webp")
    const number = String(included.size)
    const blob = await file(key)
    if (isLocal(key) && key.endsWith(".webp") && blob.size > pictureBudget) {
      // Give legacy images a stable new media name. Anki keeps files from earlier imports.
      const compact = await compactPicture(blob)
      const content = await compact.arrayBuffer()
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", content))
      const id = Array.from(hash.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("")
      name = "wp-" + id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5") + ".webp"
      if (included.has(name)) {
        stored.set(key, name)
        return name
      }
      files[number] = new Uint8Array(content)
    } else files[number] = new Uint8Array(await blob.arrayBuffer())
    media[number] = name
    included.add(name)
    stored.set(key, name)
    return name
  }
  function note(id, guid, model, modified, fields, tags) {
    db.run("INSERT INTO notes VALUES(?,?,?,?,-1,?,?,?,0,0,'')", [
      id,
      guid,
      model,
      modified,
      tags,
      fields.join("\x1f"),
      fields[0],
    ])
  }
  function card(id, ord, did, modified, due, suspended = false) {
    db.run("INSERT INTO cards VALUES(?,?,?,?,?,-1,0,?,?,0,0,0,0,0,0,0,0,'')", [
      id + 1 + ord,
      id,
      did,
      ord,
      modified,
      suspended ? -1 : 0,
      due,
    ])
  }
  try {
    for (const [index, id] of state.deck.entries()) {
      const d = state.drafts[id]
      if (!d.image || !soundName(d) || !d.de || !d.hide.length) throw Error("Unvollständig · " + d.word)
      const image = await add(d.image),
        audio = await add(soundName(d))
      const fields = [
        html(d.word),
        html(d.prompt),
        html(d.answer),
        '<img src="' + image + '">',
        (d.word === d.answer ? "" : html(d.word) + " ") + "[" + html(d.ipa) + "]",
        (wordOnly(d)
          ? `<span class="wp-label">Aussprache</span>${html(byID.get(id).key)}<span class="wp-extra"><span class="wp-label">Beispiel · Ohne Ton</span>${html(d.de)}</span>`
          : `<span class="wp-label">Zum Anhören</span>${html(d.de)}`) +
          (distinctExample(d.de, d.extra)
            ? `<span class="wp-extra"><span class="wp-label">Weiteres Beispiel</span>${html(d.extra)}</span>`
            : ""),
        `<audio controls id="aufnahme" data-speed="${d.speed}" src="${audio}"></audio><p hidden id="luecke">${html(gap(d))}</p>`,
        html((d.type === "Nomen" ? "Plural · " : "") + d.form),
        d.sound ? html(d.credit) : source(clips.get(d.audio)),
      ]
      const nid = 1798400000000 + 3 * id,
        modified =
          image !== d.image && isLocal(d.image) ? Math.max(d.modified || 0, version) : d.modified || version
      note(nid, "Wortpost" + String(id).padStart(2, "0"), 1841508454, modified, fields, " Wortpost ")
      for (const ord of [0, 1]) card(nid, ord, 1841508455 + ord, modified, index + 1)
    }
    // Anki must see references for media that currently only belong to drafts.
    const refs = new Set()
    const snapshot = structuredClone(state)
    for (const d of Object.values(snapshot.drafts)) {
      for (const key of [d.image, d.sound].filter(isLocal)) {
        const name = await add(key)
        if (key === d.image) {
          refs.add('<img src="' + name + '">')
          d.image = name
        } else refs.add("[sound:" + name + "]")
      }
    }
    const time = state.exported || Math.floor(Date.now() / 1000)
    const summary = `<h2>Wortpost · Fortschritt</h2>${state.deck.length} geprägt · ${state.today.length} für heute · ${state.ignored.length} ignoriert · ${catalog.length - [...state.deck, ...state.ignored, ...state.today].filter((id) => byID.get(id).rank).length} offen`
    const log = state.history
      .slice()
      .reverse()
      .map(
        ([at, id, action]) =>
          new Date(at).toLocaleDateString("de-DE") + " · " + html(byID.get(id).word) + " · " + html(action),
      )
    note(
      1798399999990,
      "WPStatus02",
      1841508458,
      time,
      [summary, log.join("<br>") || "Noch keine Einträge", pack(snapshot), [...refs].join("")],
      " Fortschritt ",
    )
    card(1798399999990, 0, 1841508453, time, 1, true)
    files["collection.anki2"] = db.export()
    files.media = encoder.encode(JSON.stringify(media))
    return new Blob([zipSync(files, { level: 0 })], { type: "application/octet-stream" })
  } finally {
    db.close()
  }
}

// Older decks retain the original artwork and its provenance.
const retiredStyles = new Set(["12", "17", "26", "66"])
const invalid = () => {
  throw Error("Keine gültige Wortpost-Sicherung.")
}
export function validate(state) {
  if (!state || state.version !== 2 || !state.drafts || !Array.isArray(state.history)) invalid()
  const keys = ["deck", "ignored", "today"]
  for (const key of keys) if (!Array.isArray(state[key])) invalid()
  const ids = keys.flatMap((k) => state[k])
  if (new Set(ids).size !== ids.length || ids.some((id) => !byID.has(id))) invalid()
  for (const row of state.history)
    if (!Array.isArray(row) || !Number.isFinite(row[0]) || !byID.has(row[1]) || !steps.includes(row[2]))
      invalid()
  for (const [id, d] of Object.entries(state.drafts)) {
    const item = byID.get(+id)
    if (!item || String(item.id) !== id || !d || !Array.isArray(d.hide) || !d.hide.every(Number.isInteger))
      invalid()
    for (const [key, value] of Object.entries(draft(item))) if (typeof d[key] !== typeof value) invalid()
    if (
      ![0.6, 0.7, 0.8, 0.9, 1].includes(d.speed) ||
      (d.audio && (!clips.has(d.audio) || clips.get(d.audio).de !== d.de))
    )
      invalid()
    if (d.image && d.image !== item.image && !(isLocal(d.image) && d.image.endsWith(".webp"))) invalid()
    if (d.sound && (!isLocal(d.sound) || d.sound.endsWith(".webp"))) invalid()
    if (
      d.recording != null &&
      (!d.sound ||
        d.audio ||
        typeof d.recording !== "string" ||
        !/^(?:tv2[12]-[a-f0-9]{32}|(?:wm-)?\d+)$/.test(d.recording))
    )
      invalid()
    if (retiredStyles.has(d.style)) delete d.style
    for (const id of [d.style, d.imageStyle])
      if (
        id !== undefined &&
        (typeof id !== "string" || (!Object.hasOwn(styles, id) && !retiredStyles.has(id)))
      )
        invalid()
    if (d.motif != null && (typeof d.motif !== "string" || d.motif.length > 400)) invalid()
    if (d.modified != null && !Number.isSafeInteger(d.modified)) invalid()
  }
  if (state.deck.some((id) => !state.drafts[id]?.image || !soundName(state.drafts[id]))) invalid()
  if (
    !["all", "today", "deck"].includes(state.tab) ||
    !["list", "map"].includes(state.view) ||
    !Number.isSafeInteger(state.page) ||
    state.page < 0 ||
    typeof state.query !== "string"
  )
    invalid()
  if (state.exported != null && !Number.isSafeInteger(state.exported)) invalid()
  if (
    state.map != null &&
    (!Number.isFinite(state.map.size) ||
      state.map.size < 12 ||
      state.map.size > 50 ||
      (state.map.top != null && !Number.isFinite(state.map.top)))
  )
    invalid()
  if (
    !["0", "500", "2000", "5000"].includes(state.range) ||
    !["alle", "open", "today", "ignored", "deck", "audio", "starter"].includes(state.filter)
  )
    invalid()
  if (!state.today.includes(state.active)) state.active = state.today[0] ?? null
  return state
}
export async function restore(apkg) {
  if (apkg.size > 512 * 1024 * 1024) throw Error("Maximal 512 MB pro Stapel.")
  let total = 0
  const archive = unzipSync(new Uint8Array(await apkg.arrayBuffer()), {
    filter: (entry) => {
      total += entry.originalSize
      if (total > 768 * 1024 * 1024) invalid()
      return /^(collection\.anki(2|21|21b)|media|\d+)$/.test(entry.name)
    },
  })
  let data = archive["collection.anki21"] || archive["collection.anki2"]
  if (archive["collection.anki21b"]) {
    const response = await fetch("./api/unpack", {
      method: "POST",
      headers: { "X-Wortpost": "1" },
      body: apkg,
    })
    if (!response.ok) throw Error("Modernes Anki-Paket benötigt den lokalen Wortpost-Server.")
    return restore(await response.blob())
  }
  if (!data) invalid()
  const db = await database(data)
  try {
    db.run("PRAGMA trusted_schema = OFF; PRAGMA query_only = ON")
    const rows = db.exec(
      "SELECT guid,flds FROM notes WHERE guid LIKE 'Wortpost%' OR guid='WPStatus02' ORDER BY id",
    )[0]?.values
    if (!rows) invalid()
    const backup = rows.find(([key]) => key === "WPStatus02")
    if (!backup) {
      const ids = rows.map(([guid]) => (/^Wortpost\d{2}$/.test(guid) ? Number(guid.slice(8)) : -1))
      return { state: validate(legacy({ deck: ids })), old: true }
    }
    const payload = backup[1].split("\x1f")[2]
    if (!payload?.startsWith("WP2.")) invalid()
    const state = validate(
      JSON.parse(decoder.decode(Uint8Array.from(atob(payload.slice(4)), (x) => x.charCodeAt(0)))),
    )
    const names = new Map(Object.entries(JSON.parse(decoder.decode(archive.media))).map(([k, v]) => [v, k]))
    const replaced = new Map()
    for (const d of Object.values(state.drafts)) {
      for (const field of ["image", "sound"]) {
        const key = d[field]
        if (!isLocal(key)) continue
        const bytes = archive[names.get(key)]
        if (!bytes) throw Error("Datei fehlt · " + d.word)
        const ext = key.split(".").pop()
        const type = {
          webp: "image/webp",
          wav: "audio/wav",
          mp3: "audio/mpeg",
          m4a: "audio/mp4",
          ogg: "audio/ogg",
        }[ext]
        if (!replaced.has(key)) replaced.set(key, await storeBlob(new Blob([bytes], { type }), ext))
        d[field] = replaced.get(key)
      }
    }
    return { state, old: false }
  } finally {
    db.close()
  }
}
