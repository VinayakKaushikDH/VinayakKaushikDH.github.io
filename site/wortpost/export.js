import { sqlite, gunzipSync, zipSync } from "./export-libs.mjs"

async function bytes(url) {
  const res = await fetch(url)
  if (!res.ok) throw Error(url)
  return new Uint8Array(await res.arrayBuffer())
}

// The template contains only the deck and the two card types. Stable IDs are
// independent of selection order. Bump the revision only when content changes.
const revision = 1798400000
export async function makeDeck(words, credit) {
  const sql = await sqlite({ wasmBinary: gunzipSync(await bytes("sqlite.gz")) })
  const db = new sql.Database(gunzipSync(await bytes("template.gz")))
  const files = {},
    media = {}
  try {
    for (const [index, w] of words.entries()) {
      if (!w.de) throw Error("Satz fehlt")
      const image = "wortpost-" + w.id + "-1.webp",
        sound = "wortpost-" + w.audio + ".mp3"
      for (const [url, name] of [
        [w.image, image],
        [w.src, sound],
      ]) {
        const number = Object.keys(media).length
        files[number] = await bytes(url)
        media[number] = name
      }
      const fields = [
        w.word,
        w.prompt,
        w.answer,
        '<img src="' + image + '">',
        (w.word === w.answer ? "" : w.word + " ") + "[" + w.ipa + "]",
        w.de,
        "[sound:" + sound + "]",
        (w.type === "Nomen" ? "Plural · " : "") + w.form,
        credit(w),
      ]
      const note = 1798400000000 + 3 * w.id
      db.run("INSERT INTO notes VALUES(?,?,1841508454,?,-1,?,?,?,0,0,?)", [
        note,
        "Wortpost" + String(w.id).padStart(2, "0"),
        revision,
        " A1 " + w.type + " ",
        fields.join("\x1f"),
        w.word,
        "",
      ])
      for (const ord of [0, 1]) {
        db.run("INSERT INTO cards VALUES(?,?,1841508453,?,?,-1,0,0,?,0,0,0,0,0,0,0,0,'')", [
          note + 1 + ord,
          note,
          ord,
          revision,
          index + 1,
        ])
      }
    }
    files["collection.anki2"] = db.export()
    files.media = new TextEncoder().encode(JSON.stringify(media))
    return new Blob([zipSync(files, { level: 0 })], { type: "application/octet-stream" })
  } finally {
    db.close()
  }
}
