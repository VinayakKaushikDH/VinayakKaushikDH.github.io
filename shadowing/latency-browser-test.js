import { chromium } from "playwright"
import assert from "node:assert/strict"
import { trainer } from "./server.js"

const pages = process.env.ECHO_URL
const server = pages ? null : trainer()
const browser = await chromium.launch({ args: [
  "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream",
] })
try {
  if (server) await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  const page = await browser.newPage({ viewport:{ width:1280, height:800 } })
  page.setDefaultTimeout(11000)
  const errors = []
  page.on("pageerror", e => errors.push(e.message))
  if (pages) await page.route("**/*",route => {
    const request = route.request()
    if (request.method() === "GET" && request.url().startsWith(pages)) return route.continue()
    errors.push(request.url())
    return route.abort()
  })
  await page.addInitScript(() => {
    localStorage.setItem("echo.library.v1",JSON.stringify({id:444985}))
    // Feed the actual scheduled speech through the recorder at a known
    // offset. Only the hardware leg is replaced. Capture, drawing and
    // solo replay use the production worklet and buffers.
    window.delayMs = 0
    window.buffers = []
    let input
    AudioContext.prototype.createMediaStreamSource = function() {
      input = this.createGain()
      return input
    }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function(when, offset, duration) {
      window.buffers.push(this.buffer)
      if (input) {
        const echo = this.context.createBufferSource()
        echo.buffer = this.buffer
        echo.connect(input)
        start.call(echo, when + window.delayMs / 1000, offset, duration)
        input = null
      }
      start.call(this, when, offset, duration)
    }
  })
  await page.goto(pages || "http://127.0.0.1:" + server.address().port)
  await page.waitForSelector("main:not([inert]) #record:enabled")
  console.log("Loopback phrase", await page.textContent("#sentence"))
  async function checkTake(delay, residual) {
    await page.evaluate(ms => { window.delayMs = ms },delay)
    await page.keyboard.press("Space")
    await page.waitForSelector("#record.live")
    await page.waitForSelector("#review:visible")
    await page.keyboard.press("y")
    await page.waitForFunction(() => document.getElementById("hint").textContent.includes("Your take"))
    const stats = await page.evaluate(residual => {
      const [guide, voice] = window.buffers.slice(-2)
      const input = guide.getChannelData(0), output = voice.getChannelData(0)
      const frames = Math.round(residual * voice.sampleRate / 1000)
      let maxError = 0, peak = 0
      for (let i=0; i<output.length; i++) {
        const expected = i < frames ? 0 : input[i-frames]
        maxError = Math.max(maxError,Math.abs(output[i]-expected))
        peak = Math.max(peak,Math.abs(output[i]))
      }
      // Check both polarities of the recorded waveform, independently
      // computing the expected envelope from the original voice samples.
      const wave = document.getElementById("wave")
      const w = wave.getBoundingClientRect().width, h = wave.height / 2
      const pixels = wave.getContext("2d").getImageData(0,0,wave.width,wave.height).data
      let columns = 0, errorPx = 0
      for (let x=0; x<w-2; x+=2) {
        let low = 0, high = 0
        for (let j=Math.floor(x*input.length/w); j<Math.floor((x+2)*input.length/w); j++) {
          const v = input[j-frames] ?? 0
          low = Math.min(low,v)
          high = Math.max(high,v)
        }
        if (high-low < peak*.05) continue
        let first = wave.height, last = 0
        for (let y=Math.ceil(h); y<wave.height; y++) {
          if (pixels[(y*wave.width+x)*4+3] < 110) continue
          first = Math.min(first,y)
          last = Math.max(last,y+1)
        }
        errorPx = Math.max(errorPx,Math.abs(first-h*(1.5-.44*high/peak)),Math.abs(last-h*(1.5-.44*low/peak)))
        columns++
      }
      return { samples:output.length, expected:input.length, maxError, columns, errorPx }
    },residual)
    console.log({delay,residual,...stats})
    assert.equal(stats.samples,stats.expected)
    assert(stats.maxError < 1e-5)
    assert(stats.columns > 25)
    assert(stats.errorPx < 2)
    await page.keyboard.press("Escape")
  }
  await checkTake(0,0)
  await checkTake(150,150)
  await page.keyboard.press("v")
  await page.click("#enable")
  await page.waitForSelector("#confirm[open] #enable:has-text('Use 150 ms')")
  await page.click("#enable")
  assert.equal(await page.textContent("#delay"),"150 ms")
  assert(await page.isVisible("#review"))
  await checkTake(150,0)
  await checkTake(190,40)
  await page.click("#delay")
  await page.keyboard.press("Delete")
  assert.equal(await page.textContent("#delay"),"Delay")
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
  server?.close()
}
