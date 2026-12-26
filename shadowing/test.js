import { test } from "node:test"
import assert from "node:assert/strict"
import { measure } from "../site/echo/practice.js"
import { voiceGain, melody, wordMatches, focusFor, delayProbe, measureDelay } from "../site/echo/analysis.js"
import { readCatalog, digest } from "./library/catalog.js"
import { trainer } from "./server.js"

test("delay measurement finds a quiet inverted return at different sample rates", () => {
  for (const rate of [44100,48000,96000]) {
    const probe = delayProbe(rate)
    const frames = Math.round(.15 * rate) + 7
    const echoed = probe.map((_,i) => -.12 * (probe[i-frames] ?? 0) + .002 * Math.sin(i*.07))
    assert.deepEqual(measureDelay(echoed,rate),{frames,residual:0})
  }
})
test("delay measurement rejects silence, incomplete returns and unstable latency", () => {
  const rate = 48000
  const probe = delayProbe(rate)
  assert.equal(measureDelay(new Float32Array(probe.length),rate),null)
  const missing = probe.slice()
  missing.fill(0,rate*2)
  assert.equal(measureDelay(missing,rate),null)
  const drift = probe.map((_,i) => probe[i-(i>2*rate ? 960 : 0)])
  assert.equal(measureDelay(drift,rate),null)
})

test("activity excludes edge silence and detects internal pauses", () => {
  const pcm = new Float32Array(2000)
  assert.equal(measure(pcm, 1000), null)
  pcm.fill(.8, 200, 400)
  pcm.fill(.4, 800, 1400)
  assert.deepEqual(measure(pcm, 1000), { gap: .4, start: .2, spanMs: 1200, quietMs: 400 })
})
test("local comparison can suggest a replay without recognition", () => {
  const phrase = { times:[0,300,700] }
  assert.equal(focusFor(phrase, {}), null)
  const comparison = { reference:{quietMs:0}, take:{quietMs:300, gap:.5} }
  assert.deepEqual(focusFor(phrase, {comparison}).range, [.32,.98])
  assert.equal(focusFor(phrase, {comparison, cut:true}).word, 1)
})
test("server serves only catalogued recordings and has no coaching endpoint", async t => {
  const server = trainer()
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  t.after(() => server.close())
  const origin = "http://127.0.0.1:" + server.address().port
  assert.equal((await fetch(origin + "/coach", { method:"POST" })).status,404)
  assert.equal((await fetch(origin + "/server.js")).status, 404)
  assert.equal((await fetch(origin + "/audio/999999999.mp3")).status, 404)
  const { entries, total } = await (await fetch(origin + "/library")).json()
  const catalog = readCatalog()
  assert.equal(total, catalog.length)
  assert(entries.length <= total)
  if (entries.length) {
    const row = entries[0]
    const audio = await fetch(origin + "/audio/" + row.id + ".mp3")
    assert.equal(audio.headers.get("content-type"),"audio/mpeg")
    assert.equal(digest(Buffer.from(await audio.arrayBuffer())),catalog.find(item => item.id === row.id).sha256)
  }
})
test("boost quiet takes with peak headroom, leave silence alone", () => {
  const x = new Float32Array(16000)
  assert.equal(voiceGain(x,16000),1)
  x.fill(.008)
  assert(voiceGain(x,16000)>10)
  x[500] = .45
  assert(voiceGain(x,16000) * x[500] <= .91)
})
test("pitch is relative and gaps stay empty", () => {
  const x = new Float32Array(8000)
  assert.equal(melody(x,8000).ending,null)
  for (let i=0;i<8000;i++) x[i] = .3*Math.sin(2*Math.PI*i*(i<7200 ? 160 : 200)/8000)
  const { points, ending } = melody(x,8000)
  assert(Math.abs(points[15]) < .2)
  assert(ending>3 && ending<5)
})
test("only map confident words in order", () => {
  const a = { word:"ich",conf:.8 }
  const b = { word:"dir",conf:.3 }
  assert.deepEqual(wordMatches({ de:"Kann ich dir?" },[a,b]), [null,a,null])
})
test("local word endpoint checks origin, type and sample bounds before recognition", async t => {
  let calls = 0
  const server = trainer(async bytes => {
    calls++
    assert.equal(bytes.length,80000)
    return []
  })
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  t.after(() => server.close())
  const origin = "http://127.0.0.1:" + server.address().port
  const html = await (await fetch(origin)).text()
  const token = html.match(/name="session" content="([^"]+)"/)[1]
  function send(length, headers = {}) {
    return fetch(origin + "/words", {
      method: "POST", headers: { origin, "content-type": "application/octet-stream", "x-session": token, ...headers },
      body: Buffer.alloc(length),
    })
  }
  assert.equal((await send(80000, {origin:"https://example.org"})).status,403)
  assert.equal((await send(80000, {"x-session":"missing"})).status,403)
  assert.equal((await send(80000, {"content-type":"audio/wav"})).status,415)
  assert.equal((await send(80001)).status,400)
  assert.equal((await send(175000)).status,413)
  assert.equal((await send(80000)).status,200)
  assert.equal(calls,1)
})

test("A1 entries have unique recordings, distinct sentences and one interval per word", () => {
  const rows = readCatalog()
  assert(rows.length >= 3000)
  assert.equal(new Set(rows.map(row => row.sha256)).size,rows.length)
  assert.equal(new Set(rows.map(row => row.de.toLowerCase().replace(/[.,!?]/g,""))).size,rows.length)
  for (const row of rows) {
    assert(![35,38].includes(row.id))
    assert(row.times.length >= 3 && row.times.length <= 9)
    assert.equal(row.times.length, row.de.split(" ").length + 1)
    assert(row.times.at(-1) <= row.ms)
  }
})
