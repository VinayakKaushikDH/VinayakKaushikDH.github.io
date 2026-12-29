// Import the learner's 5-column sprite sheet into the two renderers' shared asset catalog.
// Only the illustration rectangle belongs to a style. Exclude both captions and the three title tiles.
const { chromium } = require("../shadowing/node_modules/playwright")
const fs = require("node:fs")
const path = require("node:path")
const root = path.join(__dirname, "../site/wortpost")
const styles = require("../site/wortpost/styles.json")
const ids = Object.keys(styles)

async function build() {
  const sheet = fs.readFileSync(process.argv[2]).toString("base64")
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const assets = await page.evaluate(
      async ({ sheet, count }) => {
        const sprite = new Image()
        sprite.src = "data:image/jpeg;base64," + sheet
        await sprite.decode()
        if (sprite.width !== 2048 || sprite.height !== 2048 || count !== 17)
          throw Error("Expected the 2048px Wortpost reference sheet with 17 panels")
        const canvas = document.createElement("canvas")
        canvas.width = canvas.height = 294
        const ctx = canvas.getContext("2d")
        return Array.from({ length: count }, (_, index) => {
          const x = [84, 480, 877, 1273, 1669][index % 5]
          const y = [147, 643, 1139, 1637][Math.floor(index / 5)]
          ctx.drawImage(sprite, x, y, 294, 294, 0, 0, 294, 294)
          return canvas.toDataURL("image/jpeg", 0.95).split(",")[1]
        })
      },
      { sheet, count: ids.length },
    )
    const dest = path.join(root, "styles")
    fs.mkdirSync(dest, { recursive: true })
    for (const [index, id] of ids.entries())
      fs.writeFileSync(path.join(dest, id + ".jpg"), assets[index], "base64")
  } finally {
    await browser.close()
  }
}
build().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
