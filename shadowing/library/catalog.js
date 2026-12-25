import { readFileSync, readdirSync } from "node:fs"
import { createHash } from "node:crypto"

export const cache = new URL("../.cache/a1/mp3/", import.meta.url)
export const digest = bytes => createHash("sha256").update(bytes).digest("hex")

// Each recording is pinned to the text and timestamps checked in this snapshot.
export function readCatalog() {
  const [, ...lines] = readFileSync(new URL("a1.tsv", import.meta.url), "utf8").trimEnd().split(/\r?\n/)
  const ids = new Set()
  return lines.map(line => {
    const [id, topic, de, en, ms, cuts, speaker, license, audioId, author, enId, translator, sha256] = line.split("\t")
    const times = cuts.split(",").map(Number)
    if (![id, audioId, enId].every(n => /^[1-9]\d*$/.test(n)) || ids.has(id) ||
        !/^[a-f0-9]{64}$/.test(sha256) || !["CC BY 4.0","CC BY-NC 4.0"].includes(license) ||
        ![topic, author, translator, speaker, en].every(Boolean) ||
        !/^[A-ZÄÖÜ][a-zA-ZäöüÄÖÜß, ]+[.?!]$/.test(de) || de.includes("  ") ||
        !Number.isInteger(+ms) || +ms < 1000 || +ms > 5400 ||
        times.length !== de.split(" ").length + 1 ||
        times.some((t,i) => !Number.isInteger(t) || t < 0 || t > +ms || (i && t <= times[i-1]))) {
      throw new Error("Invalid library entry " + id)
    }
    ids.add(id)
    return { id:+id, topic, de, en, ms:+ms, times, speaker, license, audioId, author, enId, translator, sha256 }
  })
}

export function installed(catalog) {
  let files
  try {
    files = new Set(readdirSync(cache))
  } catch (error) {
    if (error.code === "ENOENT") return []
    throw error
  }
  return catalog.filter(row => files.has(row.id + ".mp3"))
}
