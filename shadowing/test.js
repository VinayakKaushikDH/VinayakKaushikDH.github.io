import { test } from "node:test"
import assert from "node:assert/strict"
import { measure, evidence } from "./public/practice.js"
import { trainer } from "./server.js"

test("activity excludes edge silence and detects internal pauses", () => {
  const pcm = new Float32Array(2000)
  assert.equal(measure(pcm, 1000), null)
  pcm.fill(.8, 200, 400)
  pcm.fill(.4, 800, 1400)
  assert.deepEqual(measure(pcm, 1000), { start: .2, spanMs: 1200, quietMs: 400 })
})
test("coach receives bounded measurements for known clips only", async t => {
  const m = { spanMs: 1000, quietMs: 200 }
  assert.equal(evidence(35, "Shadow", m, {spanMs: -10, quietMs: 0}), null)
  let calls = 0
  const server = trainer(async data => {
    calls++
    assert.deepEqual(data, { id: 35, mode: "Repeat", reference: m, take: m })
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
  assert.equal((await send({}, {origin:"https://example.org"})).status,403)
  assert.equal((await send({}, {"x-session":"missing"})).status,403)
  assert.equal((await send({id: 55})).status,400)
  assert.equal((await send({mode:"other"})).status,400)
  assert.equal((await send({text:"a".repeat(513)})).status,413)
  assert.equal((await send({take: {...m, extra:"ignored"}})).status,200)
  assert.equal(calls,1)
})
