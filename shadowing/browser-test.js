import { chromium } from "playwright"
import assert from "node:assert/strict"
import { resolve } from "node:path"
import { trainer } from "./server.js"

let received
const server = trainer(async data => {
  received = data
  return "Test cue"
})
const browser = await chromium.launch({ args: [
  "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream",
  "--use-file-for-fake-audio-capture=" + resolve("public/38.wav"),
] })
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } })
  page.setDefaultTimeout(5500)
  const errors = []
  page.on("pageerror", e => errors.push(e.message))
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()) })
  await page.goto("http://127.0.0.1:" + server.address().port)
  await page.waitForSelector("#record:enabled")
  const screenshot = async name => {
    if (process.env.SHOTS) await page.screenshot({path: resolve(process.env.SHOTS, name + ".png"), fullPage: true})
  }
  await screenshot("start")
  await page.keyboard.press("r")
  await page.waitForFunction(() => document.getElementById("clock").textContent !== "0.00 s")
  await page.keyboard.press("r")
  await page.keyboard.press("Space")
  await page.waitForFunction(() => document.getElementById("hint").textContent.includes("Recording"))
  await page.waitForTimeout(2950)
  await page.keyboard.press("Space")
  await page.waitForSelector("#coach:enabled")
  await screenshot("recorded")
  await page.click("#align")
  assert.equal(await page.getAttribute("#align", "aria-pressed"), "true")
  const plot = await page.locator("#plot").boundingBox()
  await page.mouse.move(plot.x + 30, plot.y + 35)
  await page.mouse.down()
  await page.mouse.move(plot.x + 165, plot.y + 60)
  await page.mouse.up()
  assert(await page.isVisible("#selection"))
  await page.click("#loop")
  await page.click("#compare")
  await page.waitForFunction(() => document.getElementById("hint").textContent.includes("Your take"))
  await page.keyboard.press("Escape")
  assert(!await page.isVisible("#selection"))
  await page.click("#coach")
  assert.equal(received, undefined)
  await page.click("#send")
  await page.waitForFunction(() => document.getElementById("cue").textContent === "Test cue")
  assert.equal(received.mode, "Shadow")
  assert.deepEqual(Object.keys(received.take), ["spanMs", "quietMs"])
  await page.click("#next")
  await page.waitForSelector("#record:enabled")
  assert(!await page.isVisible("#review"))
  await page.click("#repeat")
  await page.click("#record")
  await page.waitForFunction(() => document.getElementById("takeTime").textContent.includes("Wait"))
  await page.waitForFunction(() => document.getElementById("hint").textContent.includes("Recording"))
  await page.waitForTimeout(950)
  await page.click("#record")
  assert.equal((await page.textContent("#takeTime")).endsWith("s"), true)
  assert(parseFloat(await page.textContent("#takeTime")) < 2)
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
