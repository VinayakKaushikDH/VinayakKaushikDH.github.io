const { chromium } = require("../shadowing/node_modules/playwright")
const assert = require("node:assert/strict")
const path = require("node:path")
const url = process.env.WORTPOST_URL || "http://127.0.0.1:8055/wortpost/"
const output = process.env.WORTPOST_OUTPUT
async function checkRecordings(browser) {
  const p = await browser.newPage({ viewport: { width: 390, height: 850 } })
  p.setDefaultTimeout(15000)
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  await p.route("**/api/{text,review,picture}", (r) => r.abort())
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem("wortpost-v2")))
  const draft = async () => {
    const s = await state()
    return s.drafts[s.active]
  }
  const choose = async (prefix) => {
    const key = await p.locator(`#clip option[value^="${prefix}"]`).first().getAttribute("value")
    await p.selectOption("#clip", key)
    await p.waitForFunction((id) => {
      const s = JSON.parse(localStorage.getItem("wortpost-v2"))
      return s.drafts[s.active].recording === id
    }, key)
    return draft()
  }
  await p.goto(url)
  await p.click("#fresh")
  await p.click("#list")
  for (const word of ["sogar", "Note", "genial"]) {
    await p.fill("#query", word)
    await p.locator(".pick").first().click()
  }
  await p.click("[data-tab=today]")
  await p.waitForSelector("#clip")
  const denied = await p.evaluate(async () => {
    const r = await fetch("./api/voice", {
      method: "POST",
      headers: { "X-Wortpost": "1" },
      body: JSON.stringify({ number: "wm-0" }),
    })
    return r.status
  })
  assert.equal(denied, 422)
  for (const prefix of ["tv21-", "tv22-"]) {
    const d = await choose(prefix)
    assert.match(d.credit, /Thorsten Müller.*zenodo.org.*CC0/)
    assert.match(d.sound, /\.mp3$/)
    assert.match(d.de, /\bsogar\b/i)
    assert(d.hide.length)
    if (prefix === "tv21-") {
      await p.route("**/api/voice", (r) => r.fulfill({ status: 422 }), { times: 1 })
      const alternative = await p.locator('#clip option[value^="tv22-"]').first().getAttribute("value")
      await p.selectOption("#clip", alternative)
      await p.waitForFunction((key) => document.querySelector("#clip").value === key, d.recording)
      assert.equal((await draft()).sound, d.sound)
    }
    await p.fill("[data-field=de]", d.de.toLowerCase() + "!")
    assert.equal((await draft()).sound, d.sound)
    await p.fill("[data-field=de]", "Jetzt sogar mit einem neuen Satz.")
    assert.equal((await draft()).sound, "")
  }
  await p.click(".ticket:nth-child(2)")
  assert.equal(await p.locator('#clip optgroup[label*="Wiktionary"]').count(), 1)
  await p.fill("[data-field=de]", "Hier fehlt eine Note.")
  if (process.env.WORTPOST_NETWORK) {
    await p.keyboard.press("Escape")
    await p.keyboard.press("w")
    await p.waitForFunction(() => document.querySelector("#clip").value.startsWith("wm-"))
    const selected = await draft()
    assert.match(selected.credit, /Jeuwre.*commons.wikimedia.org.*CC BY-SA/)
    assert.match(selected.sound, /\.ogg$/)
    assert.equal(selected.de, "Hier fehlt eine Note.")
    await p.fill("[data-field=de]", "Die Note steht im Heft.")
    assert.equal((await draft()).sound, selected.sound)
    assert.match(await p.innerText("#gap"), /Die _____ steht/)
    await p.reload()
    await p.waitForSelector("#clip")
    assert.equal(await p.inputValue("#clip"), selected.recording)
    for (const [field, value] of Object.entries({
      word: "die Note",
      type: "Nomen",
      ipa: "ˈnoːtə",
      form: "die Noten",
      prompt: "Die Lehrerin gibt mir eine _____.",
      answer: "die Note",
    }))
      await p.fill(`[data-field=${field}]`, value)
    await p.setInputFiles("#picfile", path.resolve("site/wortpost/bilder/3.webp"))
    await p.waitForSelector("#mint:enabled")
    await p.click("#sample")
    await p.click("#listen")
    await p.waitForSelector("#hint")
    assert.match(await p.innerText("#hint"), /Die _____ steht/)
    await p.click("#next")
    assert.match(await p.innerText("#card"), /Die Note steht/)
    assert.equal((await p.innerText("#replay")).trim(), "Note")
    await p.keyboard.press("Escape")
    await p.click("#mint")
    const t = await choose("4244889")
    assert.match(t.credit, /tatoeba.org.*Yeti/)
    assert.match(t.sound, /\.mp3$/)
    await p.click("[data-tab=deck]")
    const pending = p.waitForEvent("download")
    await p.click("#export")
    const apkg = await pending
    if (output) await apkg.saveAs(path.join(output, "voices.apkg"))
    const other = await browser.newPage()
    await other.goto(url)
    await other.setInputFiles("#import", await apkg.path())
    await other.waitForFunction(() => JSON.parse(localStorage.getItem("wortpost-v2"))?.deck.length === 1)
    const restored = await other.evaluate(() => JSON.parse(localStorage.getItem("wortpost-v2")))
    const word = restored.drafts[restored.deck[0]]
    assert.equal(word.recording, selected.recording)
    assert.equal(word.credit, selected.credit)
    assert.match(word.sound, /\.ogg$/)
    assert.equal(restored.drafts[restored.active].credit, t.credit)
    await other.close()
  }
  assert.deepEqual(errors, [])
  await p.close()
}
async function checkPages(browser) {
  const p = await browser.newPage()
  await p.goto(url)
  await p.click("#fresh")
  await p.click("#list")
  for (const width of [1280, 390]) {
    await p.setViewportSize({ width, height: 840 })
    await p.locator("#nextpage").evaluate((b) => b.scrollIntoView({ block: "center" }))
    const button = await p.locator("#nextpage").boundingBox()
    const click = async (b) => p.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
    for (let i = 1; i <= 10; i++) {
      await click(button)
      assert.equal(await p.innerText(".pages span"), i + 1 + " / 114")
      assert.equal(await p.evaluate(() => document.activeElement.id), "nextpage")
    }
    const back = await p.locator("#prev").boundingBox()
    for (let i = 10; i >= 1; i--) {
      await click(back)
      assert.equal(await p.innerText(".pages span"), i + " / 114")
    }
    await p.keyboard.press("Enter")
    assert.equal(await p.innerText(".pages span"), "2 / 114")
    await p.keyboard.press("PageUp")
    assert.equal(await p.evaluate(() => document.activeElement.matches(".pick")), true)
  }
  await p.close()
}
async function checkProvider(browser) {
  const p = await browser.newPage({ viewport: { width: 360, height: 800 } })
  p.setDefaultTimeout(5000)
  const key = "test-only-access"
  const seen = []
  const references = new Set()
  const failures = []
  p.on("pageerror", (e) => failures.push(e.message))
  await p.route("**/api/status", (r) => r.fulfill({ json: { available: false } }))
  await p.route("**/api/{text,review,picture}", (r) => {
    failures.push("unexpected local generation")
    return r.abort()
  })
  await p.route("https://api.openai.com/**", async (r) => {
    const req = r.request()
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "authorization,content-type",
      "Access-Control-Allow-Methods": "POST",
    }
    if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers })
    const data = req.postDataJSON()
    assert.equal(req.headers().authorization, "Bearer " + key)
    seen.push(data.model)
    if (data.model === "gpt-5.4-mini") {
      assert.match(data.instructions, /different whimsical creature/)
      const cards = JSON.parse(data.input).map(({ lemma, motif }) => ({
        lemma,
        motif,
        word: lemma,
        type: "Adjektiv",
        ipa: "test",
        form: "test",
        prompt: "Das ist _____.",
        de: "Wir sagen " + lemma + ".",
      }))
      return r.fulfill({
        headers,
        json: { output: [{ content: [{ type: "output_text", text: JSON.stringify({ cards }) }] }] },
      })
    }
    assert.equal(data.model, "gpt-image-2.6-flare")
    assert.equal(data.output_format, "webp")
    assert.equal(data.size, "816x816")
    assert.equal(data.quality, "low")
    assert(req.url().endsWith("/images/edits"))
    assert.equal(data.images.length, 1)
    assert.match(data.prompt, /different silhouette, species and anatomy/)
    assert.match(data.prompt, /Recast any people/)
    assert.doesNotMatch(data.prompt, /Ein Mädchen|Ein Kind|ein Erwachsener/)
    const style = Object.entries(require("../site/wortpost/styles.json")).find(([, v]) =>
      data.prompt.includes(v[1]),
    )[0]
    const reference = require("node:fs").readFileSync("site/wortpost/styles/" + style + ".jpg", "base64")
    assert(data.images[0].image_url === "data:image/jpeg;base64," + reference)
    references.add(style)
    assert(!data.prompt.includes("Wir sagen"))
    if (data.prompt.includes("Puzzleteile")) assert.doesNotMatch(data.prompt, /Fahrrad|Helm/)
    else {
      assert.match(data.prompt, /Fahrrad/)
      assert.doesNotMatch(data.prompt, /Puzzleteile/)
    }
    const b64_json = require("node:fs").readFileSync("site/wortpost/bilder/3.webp", "base64")
    return r.fulfill({ headers, json: { data: [{ b64_json }] } })
  })
  await p.goto(url)
  await p.click("#fresh")
  assert.equal(await p.getAttribute("#access", "data-mode"), "off")
  await p.click("#access")
  await p.fill("#keyinput", key)
  await p.press("#keyinput", "Enter")
  assert.equal(await p.getAttribute("#access", "data-mode"), "api")
  await p.click("#list")
  for (const word of ["weil", "einfach"]) {
    await p.fill("#query", word)
    await p.locator(".pick").first().click()
  }
  await p.click("#start")
  await p.waitForFunction(() => document.querySelectorAll(".ticket[data-status=ready]").length === 2)
  assert.equal(references.size, 2)
  assert.deepEqual(seen, ["gpt-5.4-mini", "gpt-5.4-mini", "gpt-image-2.6-flare", "gpt-image-2.6-flare"])
  assert(!(await p.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).includes(key))
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.reload()
  await p.waitForSelector("#mint")
  assert.equal(await p.getAttribute("#access", "data-mode"), "off")
  assert.deepEqual(failures, [])
  await p.close()
}
async function checkJobs(browser) {
  const p = await browser.newPage({ viewport: { width: 448, height: 998 } })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  const stylesSent = []
  let reviewed = false,
    running = 0,
    peak = 0,
    requests = 0,
    fail = true
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem("wortpost-v2")))
  await p.route("**/api/{text,review,picture}", async (route) => {
    const req = route.request()
    const kind = req.url().split("/").pop()
    const data = req.postDataJSON()
    requests++
    if (kind === "picture") {
      assert(reviewed)
      assert.deepEqual(Object.keys(data).sort(), ["lemma", "scene", "sense", "style"])
      assert(Object.hasOwn(require("../site/wortpost/styles.json"), data.style))
      stylesSent.push(data.style)
      peak = Math.max(peak, ++running)
      await wait(300)
      running--
      if (fail && data.lemma === "nutzen") {
        fail = false
        return route.fulfill({ status: 422, json: { error: "Kein Bild" } })
      }
      return route.fulfill({ path: path.resolve("site/wortpost/bilder/3.webp") })
    }
    await wait(40)
    if (kind === "review") reviewed = true
    return route.fulfill({
      json: data.cards.map(({ lemma }) => ({
        lemma,
        word: lemma,
        type: "Adverb",
        ipa: "test",
        form: "test",
        prompt: kind === "review" ? "Du kannst das _____." : "Falsch",
        de: "Wir können " + lemma + ".",
      })),
    })
  })
  await p.goto(url)
  await p.click("#fresh")
  await p.locator(".lexeme").nth(1).hover()
  assert.equal(await p.innerText("#mapinfo em"), "and")
  await p.click("#mapinfo button:nth-of-type(2)")
  assert.equal(await p.locator(".lexeme").nth(1).innerText(), "und")
  assert.equal(await p.locator(".lexeme").nth(1).getAttribute("class"), "lexeme ignored")
  await p.click("#list")
  for (const word of ["nutzen", "sogar", "beziehungsweise"]) {
    await p.fill("#query", word)
    await p.locator(".pick").first().click()
  }
  await p.click("#start")
  await p.waitForSelector(".ticket[data-status=error]")
  await p.waitForSelector("#issues button")
  assert.equal(new Set(stylesSent).size, 3)
  assert.equal(peak, 3)
  assert.equal(requests, 5)
  assert.match(await p.innerText("#issues"), /Kein Bild/)
  assert.equal(await p.inputValue("[data-field=prompt]"), "Du kannst das _____.")
  await p.click("#issues button")
  await p.waitForFunction(() => document.querySelectorAll(".ticket[data-status=ready]").length === 3)
  const old = (await state()).drafts[100226].image
  const choices = await p.locator("#artStyle option").evaluateAll((options) => options.map((o) => o.value))
  assert.equal(choices.length, 14)
  for (const id of ["12", "17", "26", "66"]) assert(!choices.includes(id))
  assert.equal(await p.locator('#artStyle option[value="114"]').textContent(), "Risografie-Comic")
  await p.keyboard.press("g")
  await p.keyboard.press("End")
  await p.keyboard.press("Enter")
  assert.equal(await p.inputValue("#artStyle"), "114")
  assert.equal((await state()).drafts[100226].image, old)
  await p.keyboard.press("Escape")
  await p.click("#generate")
  await p.click("#suggest")
  await p.waitForSelector(".ticket[data-status=busy]", { state: "hidden" })
  const current = (await state()).drafts[100226]
  assert(current.image && current.image !== old)
  assert.equal(stylesSent.at(-1), "114")
  assert.equal(current.imageStyle, "114")
  assert.equal(await p.innerText("#styleStatus"), "Aktuelles Bild · Risografie-Comic")
  await p.click(".ticket:nth-child(2)")
  assert.equal(await p.inputValue("#artStyle"), "")
  await p.click(".ticket:first-child")
  await p.click("#suggest")
  await p.fill("[data-field=prompt]", "Mein eigener Text")
  await p.waitForSelector("#issues button")
  assert.equal(await p.inputValue("[data-field=prompt]"), "Mein eigener Text")
  await p.reload()
  await p.waitForSelector("#mint")
  assert.equal(await p.inputValue("[data-field=prompt]"), "Mein eigener Text")
  assert.equal(await p.inputValue("#artStyle"), "114")
  await p.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("wortpost-v2"))
    Object.assign(saved.drafts[saved.active], { style: "12", imageStyle: "17" })
    localStorage.setItem("wortpost-v2", JSON.stringify(saved))
  })
  await p.reload()
  await p.waitForSelector("#mint")
  assert.equal(await p.inputValue("#artStyle"), "")
  assert.equal(await p.innerText("#styleStatus"), "13 Stile im Wechsel")
  assert.equal((await state()).drafts[100226].image, current.image)
  for (const width of [320, 390, 800, 1280]) {
    await p.setViewportSize({ width, height: 850 })
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(errors, [])
  await p.close()
}
async function check(browser) {
  const p = await browser.newPage()
  const errors = []
  p.setDefaultTimeout(7500)
  p.on("pageerror", (e) => {
    errors.push(e.message)
    console.error(e)
  })
  const key = (k) => p.keyboard.press(k)
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem("wortpost-v2")))
  const save = async (name) => {
    const promise = p.waitForEvent("download")
    await p.click("#export")
    const download = await promise
    assert.equal(download.suggestedFilename(), "Wortpost.apkg")
    if (output) await download.saveAs(path.join(output, name + ".apkg"))
    return download.path()
  }
  await p.route("**/api/{text,review,picture}", (route) => route.abort())
  await p.addInitScript(() => {
    window.plays = 0
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      window.plays++
      return play.call(this)
    }
  })
  await p.goto(url)
  await p.click("#fresh")
  await p.waitForSelector(".paperwall")
  assert.match(await p.innerText("#progress"), /5\.432/)
  assert.equal(await p.locator(".lexeme").count(), 5432)
  assert.equal(await p.locator(".atlas input[type=checkbox]").count(), 0)
  await p.fill("#rank", "5432")
  await key("Enter")
  await key("+")
  await p.waitForFunction(() => JSON.parse(localStorage.getItem("wortpost-v2"))?.map.size === 32)
  await p.reload()
  await p.waitForSelector(".lexeme[aria-current]")
  assert.equal(await p.getAttribute("#rank", "placeholder"), "5432")
  assert.equal((await state()).map.size, 32)
  await p.focus(".paperwall")
  await key("Home")
  await key("ArrowRight")
  await key("+")
  await key("Space")
  assert.equal((await state()).today.length, 1)
  await key("z")
  assert.equal((await state()).today.length, 0)
  await p.locator(".lexeme").nth(2).click()
  await p.click("#mapinfo button:first-of-type")
  await p.click("#start")
  await p.waitForSelector("#mint")
  await p.click("#remove")
  await p.click("[data-tab=all]")
  await p.click("#list")
  for (const width of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 860 })
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "list width " + width)
  }
  await p.selectOption("#filter", "starter")
  await p.locator(".ignore").first().click()
  assert.equal(await p.locator(".entry").last().getAttribute("class"), "entry ignored")
  const ignored = (await state()).ignored
  await key("/")
  await p.keyboard.type("Schluessel")
  assert.equal(await p.locator(".pick").count(), 1)
  await key("ArrowDown")
  await key("Space")
  await p.fill("#query", "Hund")
  await p.click(".pick")
  await p.click("#start")
  await p.click(".queue button:nth-child(2)")
  await p.fill("[data-field=scene]", "Hund auf einer Wiese")
  await p.reload()
  await p.waitForSelector("#mint")
  assert.equal(await p.inputValue("[data-field=scene]"), "Hund auf einer Wiese")
  await p.click(".queue button:first-child")
  assert.doesNotMatch(await p.innerHTML(".work"), /creativecommons|tatoeba.org/i)
  await p.fill("[data-field=extra]", "Ich suche meinen Schlüssel.")
  await p.click("#sample")
  const prompt = await p.innerText(".wp-question")
  await key("Space")
  assert.equal(await p.innerText(".wp-question"), prompt)
  assert.match(await p.innerText(".wp-extra"), /Ich suche meinen Schlüssel/)
  await p.waitForFunction(() => window.plays === 1)
  assert.match(await p.innerText("#card"), /Schlüssel/)
  assert.doesNotMatch(await p.innerHTML("#panel"), /Quellen|creativecommons|tatoeba/i)
  await key("Enter")
  assert.equal(await p.locator("#hint").isHidden(), true)
  assert.doesNotMatch(await p.innerText("#card"), /Schlüssel/)
  await p.waitForSelector("#hint")
  assert.match(await p.innerText("#hint"), /_____/)
  await key("r")
  assert(await p.locator("#hint").isVisible())
  await key("Space")
  assert.match(await p.innerText("#card"), /Schlüssel/)
  assert.doesNotMatch(await p.innerHTML("#panel"), /Quellen|creativecommons|tatoeba/i)
  await key("Escape")
  await p.click("#mint")
  await p.click("[data-tab=deck]")
  await p.click("#credits")
  assert.match(await p.locator("#panel .log").first().innerText(), /Schlüssel/)
  assert.match(await p.locator("#panel .log").first().innerHTML(), /tatoeba.org.*479879/)
  await key("Escape")
  const small = await save("small")
  const other = await browser.newPage()
  other.setDefaultTimeout(7000)
  await other.goto(url)
  await other.setInputFiles("#import", small)
  await other.waitForSelector(".stamp")
  const restored = await other.evaluate(() => JSON.parse(localStorage.getItem("wortpost-v2")))
  assert.deepEqual(restored, await state())
  assert.deepEqual(ignored, restored.ignored)
  await other.close()
  await p.click("[data-tab=today]")
  await p.setInputFiles("#picfile", path.resolve("site/wortpost/bilder/3.webp"))
  await p.waitForFunction(() => document.querySelector("#art img")?.src.startsWith("blob:"))
  await p.click("#mint")
  const full = await save("full")
  await p.evaluate(() => localStorage.clear())
  await p.reload()
  await p.setInputFiles("#import", full)
  await p.waitForSelector('[data-id="3"] img[src^="blob:"]')
  assert.equal((await state()).deck.length, 2)
  await p.click("[data-tab=all]")
  await p.fill("#query", "")
  await p.click("#map")
  assert.equal(await p.locator(".lexeme.deck").count(), 2)
  const timeline = p.locator(".timeline input")
  await timeline.focus()
  await key("Home")
  assert.equal(await p.locator(".lexeme.deck").count(), 0)
  await key("End")
  assert.equal(await p.locator(".lexeme.deck").count(), 2)
  assert.equal(await p.innerText(".lexeme[aria-current]"), "der Hund")
  for (const width of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 860 })
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "map width " + width)
  }
  await p.click("[data-tab=deck]")
  const stamp = p.locator(".slot button").first()
  await stamp.hover()
  await p.mouse.down()
  await p.waitForSelector("#deleteStamp")
  await p.mouse.up()
  await p.click("#keep")
  assert.equal((await state()).deck.length, 2)
  await stamp.press("Delete")
  await p.click("#deleteStamp")
  assert.equal((await state()).deck.length, 1)
  assert.equal((await state()).history.at(-1)[2], "gelöscht")
  await p.reload()
  await p.waitForSelector(".slot")
  assert.equal(await p.locator(".slot").count(), 1)
  if (process.env.WORTPOST_LEGACY) {
    await p.click("[data-tab=all]")
    await p.evaluate(() => localStorage.clear())
    await p.reload()
    p.once("dialog", (d) => d.accept())
    await p.setInputFiles("#import", process.env.WORTPOST_LEGACY)
    await p.waitForSelector("#fresh", { state: "hidden" })
    assert.equal((await state()).deck.length, 16)
    await p.click("[data-tab=deck]")
    await save("migrated")
  }
  assert.deepEqual(errors, [])
  console.log("Wortpost browser checks passed")
}
chromium.launch().then(async (browser) => {
  try {
    await checkRecordings(browser)
    await checkPages(browser)
    await checkProvider(browser)
    await checkJobs(browser)
    await check(browser)
  } finally {
    await browser.close()
  }
})
