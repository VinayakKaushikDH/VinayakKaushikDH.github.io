import { mkdir, readFile, writeFile, rename } from "node:fs/promises"
import { setTimeout as pause } from "node:timers/promises"
import { recordings, digest, readCatalog } from "./catalog.js"

const catalog = readCatalog()
const verify = process.argv.includes("--verify")
await mkdir(recordings, { recursive:true })
let existing = 0, downloaded = 0, failed = 0
for (const { id, sha256 } of catalog) {
  const file = new URL(id + ".mp3", recordings)
  const bytes = await readFile(file).catch(error => {
    if (error.code !== "ENOENT") throw error
  })
  if (bytes && digest(bytes) === sha256) {
    existing++
    continue
  }
  if (verify) {
    failed++
    continue
  }
  // One request at a time, following the Tatoeba FAQ. Avoid retry storms.
  try {
    const response = await fetch("https://audio.tatoeba.org/sentences/deu/" + id + ".mp3", {
      signal: AbortSignal.timeout(20000), headers: { "User-Agent":"Echo/1.0 German sentence practice" },
    })
    if (response.status === 429) throw new Error("Rate limited. Pause before resuming the install.")
    if (!response.ok) throw new Error("HTTP " + response.status)
    const audio = Buffer.from(await response.arrayBuffer())
    if (digest(audio) !== sha256) throw new Error("Recording has changed since alignment")
    const tmp = new URL(id + ".part", recordings)
    await writeFile(tmp, audio)
    await rename(tmp, file)
    downloaded++
    if (downloaded % 100 === 0) console.log(downloaded, "recordings downloaded")
  } catch (error) {
    console.error(id, error.message)
    failed++
    if (failed >= 5 || error.message.startsWith("Rate limited")) break
  }
  await pause(125)
}
console.log(existing + downloaded, "of", catalog.length, "verified", { existing, downloaded, failed })
if (existing + downloaded !== catalog.length) process.exitCode = 1
