import { chromium } from "playwright"
import assert from "node:assert/strict"
import { resolve } from "node:path"
import { trainer } from "./server.js"

let wordBytes
const server = trainer(async pcm => {
  wordBytes = pcm.length
  return [{ word:"kann", start:0.11, end:0.55, conf:.97 }]
})
const browser = await chromium.launch({ args: [
  "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream",
  "--use-file-for-fake-audio-capture=" + resolve("../site/echo/38.wav"),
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
      const samples = this.buffer.getChannelData(0)
      const peak = samples.reduce((best,n,i) => Math.abs(n) > Math.abs(samples[best]) ? i : best, 0)
      window.starts.push({when:args[0], frames:samples.length, offset:args[1], length:args[2],
        duration:this.buffer.duration, peak:peak/samples.length, positive:samples[peak] > 0})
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
  async function layout() {
    return page.evaluate(async () => {
      await document.fonts.ready
      await new Promise(requestAnimationFrame)
      const rect = selector => document.querySelector(selector).getBoundingClientRect()
      if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight ||
          rect("#plot").height < 80 || rect("#sentence").bottom > rect("#translation").top ||
          rect("#plot").bottom > rect("#record").top || rect("#credit").bottom > innerHeight + .1)
        throw Error("Practice view does not fit " + innerWidth + " × " + innerHeight)
      return ["#sentence","#plot","#listen","#record","#compare","#timing","#credit"].map(selector => {
        const {x,y,width,height} = rect(selector)
        return [x,y,width,height]
      })
    })
  }
  const screens = [[320,568],[360,640],[390,844],[844,390],[568,320],[768,1024],[1280,720],[1360,900]]
  const initial = []
  for (const [width,height] of screens) {
    await page.setViewportSize({width,height})
    initial.push(await layout())
  }
  await screenshot("start")
  await page.keyboard.press("r")
  await page.waitForFunction(() => document.getElementById("clock").textContent !== "0.00 s")
  await page.keyboard.press("r")
  await page.keyboard.press("Space")
  await page.waitForFunction(() => document.getElementById("hint").textContent.includes("Recording"))
  assert.deepEqual(await layout(),initial.at(-1))
  await page.waitForSelector("#review:visible")
  assert.deepEqual(await layout(),initial.at(-1))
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
  await page.click("#translation")
  for (const [i,[width,height]] of screens.entries()) {
    await page.setViewportSize({width,height})
    assert.deepEqual(await layout(),initial[i])
  }
  await page.click("#translation")
  await page.click("#sentence button:first-child")
  await page.waitForFunction(() => document.getElementById("hint").textContent.includes("estimated word match"))
  const clips = await page.evaluate(() => window.starts.slice(-2))
  const canvas = await page.locator("#wave").boundingBox()
  for (const [i,clip] of clips.entries()) {
    const box = await page.locator(i ? "#takeSelection" : "#selection").boundingBox()
    assert.equal(clip.offset,i ? .11 : .09)
    assert(Math.abs(clip.length - (i ? .44 : .24)) < 1e-6)
    assert(Math.abs(box.x - canvas.x - canvas.width * clip.offset / clip.duration) < .1)
    assert(Math.abs(box.width - canvas.width * clip.length / clip.duration) < .1)
    assert(Math.abs(box.y - canvas.y - i * canvas.height/2) < .1)
    // The full-scale sample in each played buffer must reach the same
    // horizontal position on its waveform, within one drawing bucket.
    assert(await page.evaluate(({i,clip}) => {
      const wave = document.getElementById("wave")
      const x = Math.floor(wave.width * clip.peak)
      const y = Math.floor(wave.height / 2 * (i + (clip.positive ? .08 : .92)))
      const pixels = wave.getContext("2d").getImageData(x-2,y,5,1).data
      return pixels.some((v,j) => j % 4 === 3 && v > 200)
    },{i,clip}))
  }
  await page.keyboard.press("Escape")
  await page.click("#melody")
  await page.waitForSelector("#focus:visible")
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
  await page.click("#focus")
  await page.waitForSelector("#selection:visible")
  await page.keyboard.press("Escape")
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
  assert.match(await page.textContent("#transcript"), /kann/)
  await page.click("#discard")
  assert(!await page.isVisible("#review"))
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("Denied", "NotAllowedError") }
  })
  await page.click("#record")
  await page.waitForFunction(() => document.getElementById("hint").textContent.includes("Microphone unavailable"))
  await page.waitForSelector("#confirm[open]")
  await page.click("#cancel")
  assert(await page.isEnabled("#listen"))
  // Use a fresh mobile tab so recorder initialization has to run again.
  const phone = await browser.newPage({ viewport:{ width:360,height:640 }, isMobile:true,
    hasTouch:true, userAgent:"Mozilla/5.0 (Linux; Android 14) Chrome/133.0 Mobile" })
  await phone.goto(page.url())
  await phone.waitForSelector("main:not([inert]) #record:enabled")
  await phone.evaluate(() => {
    const devices = navigator.mediaDevices
    const open = devices.getUserMedia.bind(devices)
    window.requests = []
    devices.getUserMedia = async options => {
      window.requests.push({audio:options.audio, active:navigator.userActivation.isActive})
      if (window.requests.length === 1) throw new DOMException("Denied","NotAllowedError")
      if (options.audio !== true) throw new DOMException("Failed","NotReadableError")
      return open(options)
    }
    const load = Worklet.prototype.addModule
    Worklet.prototype.addModule = function(...args) {
      Worklet.prototype.addModule = load
      return Promise.reject(new Error("Transient module failure"))
    }
  })
  await phone.tap("#record")
  await phone.waitForSelector("#hint:has-text('Android settings')")
  await phone.waitForSelector("#confirm[open]")
  assert.deepEqual(await phone.evaluate(() => window.requests),[{audio:true, active:true}])
  await phone.tap("#enable")
  await phone.waitForSelector("#hint:has-text('Recorder setup failed')")
  await phone.tap("#record")
  await phone.waitForSelector("#review:visible")
  assert.equal(await phone.evaluate(() => window.requests.every(r => r.active && r.audio === true)),true)
  assert.equal(await phone.textContent("#refTime"),await phone.textContent("#takeTime"))
  await phone.close()
  assert.deepEqual(errors, [])
  console.log("Both modes, playback, selection, comparison, consent, mobile and deletion passed.")
} finally {
  await browser.close()
  server.close()
}
