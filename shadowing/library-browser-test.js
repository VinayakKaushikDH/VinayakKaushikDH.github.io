import { chromium } from "playwright"
import assert from "node:assert/strict"
import { resolve } from "node:path"
import { trainer } from "./server.js"

const pages = process.env.ECHO_URL
const server = pages ? null : trainer()
const browser = await chromium.launch({ args: [
  "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream",
  "--use-file-for-fake-audio-capture=" + resolve("../site/echo/38.wav"),
] })
try {
  if (server) await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  const page = await browser.newPage({ viewport: {width:1350,height:940} })
  page.setDefaultTimeout(pages ? 15000 : 7500)
  const errors = []
  page.on("pageerror", e => { console.error(e); errors.push(e.message) })
  page.on("console", msg => { if (msg.type()==="error") console.error(msg.text()) })
  const screenshot = async name => {
    if (process.env.SHOTS) await page.screenshot({path:resolve(process.env.SHOTS,name+".png"),fullPage:true})
  }
  if (pages) {
    await page.route("**/*", route => {
      const request = route.request()
      if (request.method() === "GET" && request.url().startsWith(pages)) return route.continue()
      errors.push(request.method() + " " + request.url())
      return route.abort()
    })
  }
  await page.goto(pages || "http://127.0.0.1:" + server.address().port)
  await page.waitForSelector("main:not([inert]) #record:enabled")
  assert.equal(await page.isVisible("#words"), !pages)
  const rows = await page.evaluate(async pages => {
    if (!pages) return (await (await fetch("./library")).json()).entries
    const { parseCatalog } = await import("./catalog.js")
    return parseCatalog(await (await fetch("./a1.tsv")).text())
  }, !!pages)
  if (pages) assert(rows.length >= 3000)
  if (rows.length === 0) {
    assert.match(await page.textContent("#number"),/Demo/)
    console.log("Demo fallback passed. Install the library to test A1 playback.")
  } else {
    assert.equal(await page.textContent("#sentence"),rows[0].de)
    await screenshot("a1")
    await page.keyboard.press("Space")
    await page.waitForSelector("#review:visible")
    assert.equal(await page.textContent("#refTime"),await page.textContent("#takeTime"))
    await page.keyboard.press("c")
    await page.waitForFunction(() => document.getElementById("hint").textContent.includes("Both voices"))
    await page.keyboard.press("l")
    await page.waitForSelector("#collection[open]")
    await screenshot("library")
    if (rows.length>30) {
      await page.click("#morePage")
      assert.match(await page.textContent("#matches"),/^31/)
      await page.click("#backPage")
    }
    await page.selectOption("#kind","questions")
    await page.selectOption("#size","short")
    const short = rows.filter(row => row.de.endsWith("?") && row.times.length<=4)
    if (short.length >= 2) {
      await page.locator("#results>div button:first-child").first().click()
      await page.waitForSelector("#record:enabled")
      await page.keyboard.press("ArrowRight")
      assert.equal(await page.textContent("#sentence"),short[1].de)
      await page.keyboard.press("ArrowLeft")
      assert.equal(await page.textContent("#sentence"),short[0].de)
      await page.keyboard.press("l")
    }
    await page.click("#resetFilters")
    await page.fill("#search","unfindable keyword")
    assert(await page.isDisabled("#random"))
    const selected = rows.find(row=> row.topic==="Food & drink" && row.de.includes("Kaffee")) ?? rows[0]
    await page.fill("#search",selected.en)
    await page.selectOption("#topic",selected.topic)
    await page.selectOption("#speaker",selected.speaker)
    await page.setViewportSize({width:390,height:844})
    await screenshot("find")
    const row = page.locator("#results>div").filter({has:page.getByText(selected.de,{exact:true})}).first()
    await row.locator(".star").click()
    await row.locator("button").first().click()
    await page.waitForSelector("#record:enabled")
    assert.equal(await page.textContent("#sentence"),selected.de)
    assert.equal(await page.getAttribute("#save","aria-pressed"),"true")
    assert((await page.textContent("#credit")).includes(selected.speaker))
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth))
    await page.click("#sentence button:first-child")
    await page.waitForSelector("#selection:visible")
    await page.reload()
    await page.waitForSelector("main:not([inert]) #record:enabled")
    assert.equal(await page.textContent("#sentence"),selected.de)
    await page.click("#browse")
    await page.click("#resetFilters")
    await page.selectOption("#kind","saved")
    assert.equal(await page.locator("#results>div").count(),1)
    await page.click("#random")
    await page.waitForSelector("#record:enabled")
    assert.equal(await page.textContent("#sentence"),selected.de)
    console.log(rows.length, "entries, filter, saved, reload, attribution, playback and mobile checks passed.")
    if (process.env.DECODE_ALL) {
      const bad = await page.evaluate(async rows => {
        const { prepareGuide } = await import("./analysis.js")
        const ctx=new OfflineAudioContext(1,1,48000)
        const failed=[]
        let n=0
        async function decode() {
          while (n<rows.length) {
            const row=rows[n++]
            try {
              const res=await fetch("./audio/"+row.id+".mp3")
              const audio=prepareGuide(ctx,await ctx.decodeAudioData(await res.arrayBuffer()))
              const ms=audio.duration*1000
              if(Math.abs(row.ms-ms)>70 || row.times.at(-1)>ms+10 || audio.numberOfChannels!==1 || !audio.getChannelData(0).some(sample=>Math.abs(sample)>.01)) failed.push([row.id,row.ms,ms,row.times.at(-1),audio.numberOfChannels])
            } catch { failed.push([row.id,"decode error"]) }
          }
        }
        await Promise.all([decode(),decode(),decode(),decode()])
        return failed
      },rows)
      console.log("Browser decode exceptions",bad.length,bad.slice(0,10))
      assert.equal(bad.length,0)
    }
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
  server?.close()
}
