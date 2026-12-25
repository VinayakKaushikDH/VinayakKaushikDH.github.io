import { chromium } from "playwright"
import assert from "node:assert/strict"
import { resolve } from "node:path"
import { trainer } from "./server.js"

let received, wordBytes
const server = trainer(async data => {
  received = data
  return "Test cue"
}, async pcm => {
  wordBytes = pcm.length
  return [{ word:"kann", start:0.11, end:0.55, conf:.97 }]
})
const browser = await chromium.launch({ args: [
  "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream",
  "--use-file-for-fake-audio-capture=" + resolve("public/38.wav"),
] })
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } })
  page.setDefaultTimeout(8000)
  await page.addInitScript(() => {
    window.starts = []
    window.panValues = []
    const ramp = AudioParam.prototype.setTargetAtTime
    AudioParam.prototype.setTargetAtTime = function(...args) {
      if (this.minValue === -1 && this.maxValue === 1) window.panValues.push(args[0])
      return ramp.apply(this,args)
    }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function(...args) {
      window.starts.push({when:args[0], frames:this.buffer.length, offset:args[1], length:args[2]})
      start.apply(this,args)
    }
  })
  const errors = []
  page.on("pageerror", e => { console.error(e); errors.push(e.message) })
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()) })
  await page.goto("http://127.0.0.1:" + server.address().port + "/?demo")
  await page.waitForSelector("main:not([inert]) #record:enabled")
  const screenshot = async name => {
    if (process.env.SHOTS) await page.screenshot({path: resolve(process.env.SHOTS, name + ".png"), fullPage: true})
  }
  await screenshot("start")
  await page.keyboard.press("r")
  await page.waitForFunction(() => document.getElementById("clock").textContent !== "0.00 s")
  await page.keyboard.press("r")
  await page.keyboard.press("Space")
  await page.waitForFunction(() => document.getElementById("hint").textContent.includes("Recording"))
  await page.waitForSelector("#review:visible")
  assert.equal(await page.textContent("#refTime"),await page.textContent("#takeTime"))
  assert.equal(wordBytes, undefined)
  await page.click("#split")
  await page.keyboard.press("c")
  await page.waitForFunction(() => document.getElementById("hint").textContent.includes("Both voices"))
  const pair = await page.evaluate(() => window.starts.slice(-2))
  assert.equal(pair[0].when, pair[1].when)
  assert.equal(pair[0].frames, pair[1].frames)
  const pans = await page.evaluate(() => window.panValues.slice(-2))
  assert.deepEqual(pans, [-1,1])
  await page.keyboard.press("Escape")
  await page.click("#split")
  await page.click("#words")
  assert.equal(wordBytes, undefined)
  await page.click("#enable")
  await page.waitForFunction(() => document.getElementById("transcript").textContent.includes("kann"))
  assert(wordBytes > 79000 && wordBytes < 80500)
  await page.click("#melody")
  await page.waitForSelector("#coach:enabled")
  await screenshot("recorded")
  await page.click("#timing button:first-child")
  await page.waitForFunction(() => document.getElementById("hint").textContent.includes("estimated word match"))
  const word = await page.evaluate(() => window.starts.slice(-2))
  assert.equal(word[0].when, word[1].when)
  assert.notEqual(word[0].length, word[1].length)
  await page.keyboard.press("Escape")
  await page.click("#align")
  assert.equal(await page.getAttribute("#align", "aria-pressed"), "true")
  const plot = await page.locator("#plot").boundingBox()
  await page.mouse.move(plot.x + 30, plot.y + 35)
  await page.mouse.down()
  await page.mouse.move(plot.x + 165, plot.y + 60)
  await page.mouse.up()
  assert(await page.isVisible("#selection"))
  await page.click("#align")
  await page.mouse.move(plot.x + 30, plot.y + 35)
  await page.mouse.down()
  await page.mouse.move(plot.x + 165, plot.y + 60)
  await page.mouse.up()
  await page.click("#loop")
  const before = await page.evaluate(() => window.starts.length)
  await page.click("#compare")
  await page.waitForFunction(n => window.starts.length >= n+4, before)
  const loops = await page.evaluate(() => window.starts.slice(-4))
  assert.equal(loops[0].when,loops[1].when)
  assert.equal(loops[2].when,loops[3].when)
  await page.keyboard.press("Escape")
  assert(!await page.isVisible("#selection"))
  await page.click("#coach")
  assert.equal(received, undefined)
  await page.click("#send")
  await page.waitForFunction(() => document.getElementById("cue").textContent === "Test cue")
  assert.equal(received.mode, "Shadow")
  assert.deepEqual(Object.keys(received.take), ["spanMs", "quietMs", "ending"])
  assert.equal(received.words[0],440)
  assert(!JSON.stringify(received).includes("kann"))
  await page.click("#next")
  await page.waitForSelector("#record:enabled")
  assert(!await page.isVisible("#review"))
  await page.click("#repeat")
  await page.click("#record")
  await page.waitForFunction(() => document.getElementById("takeTime").textContent.includes("Wait"))
  await page.waitForFunction(() => document.getElementById("hint").textContent.includes("Recording"))
  await page.waitForSelector("#review:visible")
  assert.equal((await page.textContent("#takeTime")).endsWith("s"), true)
  assert.equal(await page.textContent("#refTime"),await page.textContent("#takeTime"))
  await page.click("#record")
  await page.waitForSelector("#record.live")
  await page.click("#record")
  assert(await page.isVisible("#review"))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.click("#translation")
  await screenshot("mobile")
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.click("#prev")
  assert.equal(await page.textContent("#cue"), "Test cue")
  await page.click("#discard")
  assert(!await page.isVisible("#review"))
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("Denied", "NotAllowedError") }
  })
  await page.click("#record")
  await page.waitForFunction(() => document.getElementById("hint").textContent.includes("Microphone unavailable"))
  assert(await page.isEnabled("#listen"))
  assert.deepEqual(errors, [])
  console.log("Both modes, playback, selection, comparison, consent, mobile and deletion passed.")
} finally {
  await browser.close()
  server.close()
}
