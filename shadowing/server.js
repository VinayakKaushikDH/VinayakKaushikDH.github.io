import { webRoot, recordings, digest, installed, readCatalog } from "./library/catalog.js"
import { createServer } from "node:http"
import { randomUUID } from "node:crypto"
import { spawn } from "node:child_process"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { phrases } from "../site/echo/practice.js"
import { alphabet } from "../site/echo/alphabet.js"

const catalog = readCatalog()
const entries = installed(catalog)
const tracks = new Map(entries.map(row => ["/audio/" + row.id + ".mp3", row]))
const library = JSON.stringify({ total: catalog.length, entries: entries.map(({sha256, ...row}) => row) })

const files = new Map([
  ["/", "text/html"], ["/icon.svg", "image/svg+xml"], ["/style.css", "text/css"], ["/app.js", "text/javascript"],
  ["/keys.js", "text/javascript"], ["/source-sans-3.woff2", "font/woff2"],
  ["/catalog.js", "text/javascript"], ["/library.js", "text/javascript"], ["/alphabet.js", "text/javascript"], ["/storage.js", "text/javascript"], ["/analysis.js", "text/javascript"], ["/practice.js", "text/javascript"], ["/capture.js", "text/javascript"],
  ...phrases.map(p => ["/" + p.id + ".wav", "audio/wav"]),
  ...alphabet.map(row => ["/" + row.audioUrl.slice(2), row.audioUrl.endsWith(".mp3") ? "audio/mpeg" : "audio/ogg"]),
])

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

export function trainer(transcribe = recognize) {
  const token = randomUUID()
  let busy = false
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
        const bytes = await readFile(new URL(row.id + ".mp3", recordings))
        if (digest(bytes) !== row.sha256) return fail(409)
        return res.writeHead(200, { "Content-Type":"audio/mpeg" }).end(bytes)
      }
      if (req.method === "GET" && files.has(req.url)) {
        const path = req.url === "/" ? "/index.html" : req.url
        const file = await readFile(new URL("." + path, webRoot))
        res.writeHead(200, { "Content-Type": files.get(req.url) })
        return res.end(req.url === "/" ? file.toString().replace("<!-- local-session -->", '<meta name="session" content="' + token + '">') : file)
      }
      if (req.method !== "POST" || req.url !== "/words") return fail(404)
      if (req.headers.origin !== "http://" + host || req.headers["x-session"] !== token) return fail(403)
      if (req.headers["content-type"] !== "application/octet-stream") return fail(415)
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 174000) return fail(413)
        chunks.push(chunk)
      }
      if (size < 1000 || size % 2) return fail(400)
      if (busy) return fail(429)
      busy = true
      const controller = new AbortController()
      res.on("close", () => controller.abort())
      try {
        const result = await transcribe(Buffer.concat(chunks), controller.signal)
        res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(result))
      } finally {
        busy = false
      }
    } catch {
      if (!res.destroyed) fail(502)
    }
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = trainer()
  server.listen(Number(process.env.PORT ?? 8048), "127.0.0.1", () => {
    console.log("Echo · http://127.0.0.1:" + server.address().port)
  })
}
