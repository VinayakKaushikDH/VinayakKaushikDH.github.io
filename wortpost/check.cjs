const { chromium } = require("../shadowing/node_modules/playwright")
const assert = require("node:assert/strict")
const path = require("node:path")
const url = process.env.WORTPOST_URL || "http://127.0.0.1:8054/wortpost/"

async function check(browser) {
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("response", (r) => {
    if (!r.ok()) errors.push(r.url())
  })
  await page.goto(url)
  const press = (key) => page.keyboard.press(key)
  await page.waitForSelector(".stamp")
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 860 })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await press("ArrowRight")
  await press("i")
  assert.equal(await page.locator(".stamp").count(), 15)
  await press("z")
  await press("/")
  await page.keyboard.type("Schluessel")
  assert.equal(await page.locator(".stamp").count(), 1)
  await press("ArrowDown")
  await press("Space")
  await page.reload()
  await page.waitForSelector("#start")
  assert.equal(await page.locator("#count").innerText(), "1")
  await press("Enter")
  await page.waitForSelector("#next")
  assert.equal(await page.locator("#card img").count(), 1)
  await press("Space")
  assert.match(await page.locator("#card").innerText(), /der Schlüssel/)
  await press("Enter")
  assert.equal(await page.locator("#card img").count(), 0)
  assert.doesNotMatch(await page.locator("#card").innerText(), /Schlüssel/)
  await press("Space")
  await press("a")
  for (const size of [1, 16]) {
    if (size === 16) {
      await page.click("[data-tab=all]")
      for (let i = 1; i < 16; i++) await page.locator('[data-id="' + i + '"] .stamp').click()
      await page.click("#start")
      for (let i = 1; i < 16; i++) {
        for (const key of ["Space", "Enter", "Space", "a"]) await press(key)
      }
    }
    assert.equal(await page.locator(".stamp").count(), size)
    const download = page.waitForEvent("download")
    await page.click("#export")
    const file = await download
    assert.equal(file.suggestedFilename(), "Wortpost.apkg")
    if (process.env.WORTPOST_OUTPUT)
      await file.saveAs(path.join(process.env.WORTPOST_OUTPUT, "wp" + size + ".apkg"))
    console.log(size, "notes exported")
  }
  assert.deepEqual(errors, [])
}
chromium.launch().then(async (browser) => {
  try {
    await check(browser)
  } finally {
    await browser.close()
  }
})
