import { cache, digest, installed, readCatalog } from "./library/catalog.js"
import { createServer } from "node:http"
import { randomUUID } from "node:crypto"
import { spawn } from "node:child_process"
import { readFile, mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { evidence, report, phrases } from "./public/practice.js"

const catalog = readCatalog()
const entries = installed(catalog)
const tracks = new Map(entries.map(row => ["/audio/" + row.id + ".mp3", row]))
const allPhrases = [...phrases, ...entries]
const library = JSON.stringify({ total: catalog.length, entries: entries.map(({sha256, ...row}) => row) })

const files = new Map([
  ["/", "text/html"], ["/icon.svg", "image/svg+xml"], ["/style.css", "text/css"], ["/app.js", "text/javascript"],
  ["/library.js", "text/javascript"], ["/analysis.js", "text/javascript"], ["/practice.js", "text/javascript"], ["/capture.js", "text/javascript"],
  ...phrases.map(p => ["/" + p.id + ".wav", "audio/wav"]),
])

export async function coach(data, signal) {
  const directory = await mkdtemp(join(tmpdir(), "shadowing-"))
  try {
    const phrase = allPhrases.find(p => p.id === data.id)
    const targets = phrase.de.replace(/[.,!?]/g, "").split(" ").map((word,i) =>
      [word, phrase.times[i+1] - phrase.times[i], data.words?.[i] ?? null])
    const prompt = `You coach spoken German. Give a specific two-step drill for "${phrase.de}" in English (maximum 55 words).
Pick one short German fragment. Show its stressed syllable in capitals and a precise way to rehearse it
(e.g. build backwards from the ending, or hum the question contour). Ground it in one reliable difference.
If none, give a listening experiment for this exact phrase. Avoid generic advice, scores or markdown.
The recording stops at the reference length. cut means sound near that cutoff. spanMs is activity span,
quietMs longest internal quiet over 180 ms, ending approximate final pitch change in semitones.
Word triples are [target, reference ms, estimated take ms]. Only compare paired words differing by at least 110 ms.
Null means unavailable. Word times are approximate. Never infer omissions, phoneme errors or heard speech.
No tools. Measurements: ${JSON.stringify(data)}. Word triples: ${JSON.stringify(targets)}`
    return await new Promise((resolve, reject) => {
      const child = spawn("codex", [
        "--ask-for-approval", "never", "exec", "--ephemeral", "--skip-git-repo-check",
        "--sandbox", "read-only", "--no-read-memories", "--no-subagents", "--web-search", "disabled",
        "--disable", "shell_tool", "--disable", "apps", "--disable", "plugins", "--color", "never", "-",
      ], { cwd: directory, stdio: ["pipe", "pipe", "ignore"], signal, timeout: 60000 })
      let answer = ""
      child.on("error", reject)
      child.stdin.on("error", reject)
      child.stdout.setEncoding("utf8")
      child.stdout.on("data", chunk => {
        answer += chunk
        if (answer.length > 2000) child.kill()
      })
      child.on("close", code => {
        if (code === 0 && answer.trim() && answer.length <= 2000) resolve(answer.trim())
        else reject(new Error("Codex did not return a cue."))
      })
      child.stdin.end(prompt)
    })
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

export function recognize(pcm, signal) {
  return new Promise((resolve, reject) => {
    const child = spawn(fileURLToPath(new URL("./.venv/bin/python", import.meta.url)), ["-I", "-B", "recognize.py"], {
      cwd: new URL(".", import.meta.url), stdio: ["pipe", "pipe", "ignore"], signal, timeout: 15000,
    })
    let output = ""
    child.on("error", reject)
    child.stdin.on("error", reject)
    child.stdout.on("data", chunk => { output += chunk })
    child.on("close", code => {
      if (code !== 0) return reject(new Error("Word check unavailable"))
      try { resolve(JSON.parse(output)) } catch (error) { reject(error) }
    })
    child.stdin.end(pcm)
  })
}

export function trainer(analyze = coach, transcribe = recognize) {
  const token = randomUUID()
  const busy = new Set()
  return createServer(async (req, res) => {
    if (req.url === "/?demo") req.url = "/"
    const host = "127.0.0.1:" + req.socket.localPort
    const fail = code => res.writeHead(code).end()
    res.setHeader("Cache-Control", "no-store")
    res.setHeader("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
    res.setHeader("X-Content-Type-Options", "nosniff")
    if (req.headers.host !== host) return fail(403)
    try {
      if (req.method === "GET" && req.url === "/library") {
        return res.writeHead(200, { "Content-Type":"application/json" }).end(library)
      }
      if (req.method === "GET" && tracks.has(req.url)) {
        const row = tracks.get(req.url)
        const bytes = await readFile(new URL(row.id + ".mp3", cache))
        if (digest(bytes) !== row.sha256) return fail(409)
        return res.writeHead(200, { "Content-Type":"audio/mpeg" }).end(bytes)
      }
      if (req.method === "GET" && files.has(req.url)) {
        const path = req.url === "/" ? "/index.html" : req.url
        const file = await readFile(new URL("./public" + path, import.meta.url))
        res.writeHead(200, { "Content-Type": files.get(req.url) })
        return res.end(req.url === "/" ? file.toString().replace("SESSION_TOKEN", token) : file)
      }
      if (req.method !== "POST" || !["/coach", "/words"].includes(req.url)) return fail(404)
      if (req.headers.origin !== "http://" + host || req.headers["x-session"] !== token) return fail(403)
      const wordsOnly = req.url === "/words"
      if (req.headers["content-type"] !== (wordsOnly ? "application/octet-stream" : "application/json")) return fail(415)
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > (wordsOnly ? 174000 : 512)) return fail(413)
        chunks.push(chunk)
      }
      let data = Buffer.concat(chunks)
      if (wordsOnly) {
        if (size < 1000 || size % 2) return fail(400)
      } else {
        const { id, mode, reference, take, words, cut } = JSON.parse(data) ?? {}
        data = report(evidence(id, mode, reference, take, allPhrases), words, cut, allPhrases)
        if (!data) return fail(400)
      }
      if (busy.has(req.url)) return fail(429)
      busy.add(req.url)
      const controller = new AbortController()
      res.on("close", () => controller.abort())
      try {
        const result = wordsOnly ? await transcribe(data, controller.signal) : { cue: await analyze(data, controller.signal) }
        res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(result))
      } finally {
        busy.delete(req.url)
      }
    } catch (error) {
      if (!res.destroyed) fail(error instanceof SyntaxError ? 400 : 502)
    }
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = trainer()
  server.listen(Number(process.env.PORT ?? 8048), "127.0.0.1", () => {
    console.log("Echo · http://127.0.0.1:" + server.address().port)
  })
}
