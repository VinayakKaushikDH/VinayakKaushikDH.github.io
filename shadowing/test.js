import { test } from "node:test"
import assert from "node:assert/strict"
import { measure, evidence } from "./public/practice.js"
import { voiceGain, melody, wordMatches } from "./public/analysis.js"
import { readCatalog, digest } from "./library/catalog.js"
import { trainer } from "./server.js"

test("activity excludes edge silence and detects internal pauses", () => {
  const pcm = new Float32Array(2000)
  assert.equal(measure(pcm, 1000), null)
  pcm.fill(.8, 200, 400)
  pcm.fill(.4, 800, 1400)
  assert.deepEqual(measure(pcm, 1000), { gap: .4, start: .2, spanMs: 1200, quietMs: 400 })
})
test("coach receives bounded measurements for known clips only", async t => {
  const m = { spanMs: 1000, quietMs: 200, ending:null }
  assert.equal(evidence(35, "Shadow", m, {spanMs: -10, quietMs: 0}), null)
  let calls = 0
  const server = trainer(async data => {
    calls++
    assert.deepEqual(data, { id: 35, mode: "Repeat", reference: m, take: m, cut:false, words:null })
    return "cue"
  })
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  t.after(() => server.close())
  const origin = "http://127.0.0.1:" + server.address().port
  const html = await (await fetch(origin)).text()
  const token = html.match(/name="session" content="([^"]+)"/)[1]
  function send(extra, headers = {}) {
    return fetch(origin + "/coach", {
      method: "POST", headers: { origin, "content-type": "application/json", "x-session": token, ...headers },
      body: JSON.stringify({ id: 35, mode: "Repeat", reference: m, take: m, ...extra }),
    })
  }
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
  assert.equal((await send({}, {origin:"https://example.org"})).status,403)
  assert.equal((await send({}, {"x-session":"missing"})).status,403)
  assert.equal((await send({id: 55})).status,400)
  assert.equal((await send({mode:"other"})).status,400)
  assert.equal((await send({text:"a".repeat(513)})).status,413)
  assert.equal((await send({take: {...m, extra:"ignored"}})).status,200)
  assert.equal(calls,1)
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
  const server = trainer(undefined, async bytes => {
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
