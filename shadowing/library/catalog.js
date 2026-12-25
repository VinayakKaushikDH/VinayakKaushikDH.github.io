import { readFileSync, readdirSync } from "node:fs"
import { createHash } from "node:crypto"

import { parseCatalog } from "../../site/echo/catalog.js"

export const webRoot = new URL("../../site/echo/", import.meta.url)
export const recordings = new URL("audio/", webRoot)
export const digest = bytes => createHash("sha256").update(bytes).digest("hex")

export function readCatalog() {
  return parseCatalog(readFileSync(new URL("a1.tsv", webRoot), "utf8"))
}

export function installed(catalog) {
  let files
  try {
    files = new Set(readdirSync(recordings))
  } catch (error) {
    if (error.code === "ENOENT") return []
    throw error
  }
  return catalog.filter(row => files.has(row.id + ".mp3"))
}
