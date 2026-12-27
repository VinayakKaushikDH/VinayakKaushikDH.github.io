import { parseCatalog } from "./catalog.js"
import { alphabet } from "./alphabet.js"

const $ = id => document.getElementById(id)
const store = "echo.library.v1"
const blank = { search:"", topic:"", speaker:"", size:"", kind:"" }
const fold = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ß","ss")
const time = row => (row.ms / 1000).toFixed(1) + " s"
const count = n => n.toLocaleString("en-US")
const byName = (a,b) => a.localeCompare(b)
const pageSize = 30

export function createLibrary(catalog, choose, stopPlayback, localSession) {
  let prefs = {}
  try { prefs = JSON.parse(localStorage.getItem(store)) || {} } catch { /* private browsing */ }
  const saved = new Set(prefs.saved)
  const demo = new URLSearchParams(location.search).has("demo")
  let active = { ...blank, ...prefs.filter }
  let queue = [], results = [], current, page = 0
  function persist() {
    try {
      if (current != null && catalog[current].topic !== "Demo") prefs = { filter:active, id:catalog[current].id }
      localStorage.setItem(store, JSON.stringify({ ...prefs, saved:[...saved] }))
    } catch { /* The session remains usable without local storage. */ }
  }
  function filterBy(filter) {
    const query = fold(filter.search.trim())
    const matches = []
    catalog.forEach((row,i) => {
      if (filter.topic && filter.topic !== row.topic) return
      if (!filter.topic && filter.kind !== "saved" && row.topic === "Demo") return
      if (filter.speaker && filter.speaker !== row.speaker) return
      if (filter.kind === "saved" && !saved.has(row.id)) return
      if (filter.kind === "questions" && !row.de.endsWith("?")) return
      const length = row.times.length-1
      if (filter.size === "short" && length > 3) return
      if (filter.size === "medium" && (length < 4 || length > 5)) return
      if (filter.size === "long" && length < 6) return
      if (query && !fold(row.de + " " + row.en).includes(query)) return
      matches.push(i)
    })
    return matches
  }
  function controls() {
    return Object.fromEntries(Object.keys(blank).map(key => [key, $(key).value]))
  }
  function setControls(values) {
    for (const key of Object.keys(blank)) $(key).value = values[key]
  }
  function activate(i) {
    active = controls()
    queue = results
    $("collection").close()
    choose(i)
  }
  function mark(button, row) {
    button.setAttribute("aria-pressed", saved.has(row.id))
    button.title = saved.has(row.id) ? "Remove from saved" : "Save item"
    button.setAttribute("aria-label",button.title)
    button.textContent = saved.has(row.id) ? "★" : "☆"
  }
  function toggle(row) {
    if (saved.has(row.id)) saved.delete(row.id)
    else saved.add(row.id)
    if (active.kind === "saved") {
      // Keep the open phrase in place until the learner moves on.
      queue = filterBy(active)
      if (!queue.includes(current)) queue.push(current)
      queue.sort((a,b) => a-b)
      showPosition()
    }
    mark($("save"),catalog[current])
    persist()
  }
  function list() {
    const first = page * pageSize
    $("matches").textContent = results.length ? (first + 1) + "–" + Math.min(first + pageSize,results.length) + " of " + count(results.length) : "No phrases match. Try another filter."
    $("backPage").disabled = page === 0
    $("morePage").disabled = first + pageSize >= results.length
    $("random").disabled = !results.length
    $("results").replaceChildren()
    for (const i of results.slice(first,first+pageSize)) {
      const row = catalog[i]
      const line = document.createElement("div")
      const button = document.createElement("button")
      const title = document.createElement("strong")
      const meaning = document.createElement("span")
      const detail = document.createElement("small")
      title.lang = "de"
      title.textContent = row.de
      meaning.textContent = row.en
      detail.textContent = row.topic + " · " + row.speaker + " · " + time(row)
      button.dataset.key = "Enter"
      button.append(title, meaning, detail)
      button.onclick = () => activate(i)
      if (i === current) line.className = "chosen"
      const star = document.createElement("button")
      star.className = "star"
      star.dataset.key = "B"
      mark(star,row)
      star.onclick = () => {
        toggle(row)
        if ($("kind").value === "saved") search()
        else mark(star,row)
      }
      line.append(button,star)
      $("results").append(line)
    }
    $("results").scrollTop = 0
  }
  function search() {
    active = controls()
    results = filterBy(controls())
    page = 0
    list()
    persist()
  }
  $("browse").onclick = () => {
    stopPlayback()
    setControls(active)
    results = filterBy(controls())
    page = Math.max(0,Math.floor(results.indexOf(current)/pageSize))
    list()
    $("collection").showModal()
  }
  for (const key of Object.keys(blank)) $(key).oninput = search
  $("resetFilters").onclick = () => { setControls(blank); search() }
  $("backPage").onclick = () => { page--; list() }
  $("morePage").onclick = () => { page++; list() }
  $("random").onclick = () => activate(results[Math.floor(Math.random()*results.length)])
  $("save").onclick = () => toggle(catalog[current])
  function showPosition() {
    const row = catalog[current]
    const level = document.createElement("b")
    level.textContent = row.topic === "Demo" ? "Demo" : row.topic === "German alphabet" ? "Letters" : "A1"
    $("number").replaceChildren(level, row.topic === "Demo" ? "Practice" : row.topic)
    $("position").textContent = count(queue.indexOf(current)+1) + " / " + count(queue.length)
  }
  function showSource(row) {
    const target = $("credit")
    target.replaceChildren()
    const link = (text, url) => {
      const a = document.createElement("a")
      a.href = url
      a.target = "_blank"
      a.rel = "noopener noreferrer"
      a.textContent = text
      return a
    }
    if (row.topic === "Demo") {
      target.append(link("Thorsten-Voice Mini · CC0", "https://huggingface.co/datasets/Thorsten-Voice/TV-24kHz-2025.12-Neutral-FT-Mini"))
      return
    }
    if (row.sourceUrl) {
      target.append(link("Wikimedia Commons · " + row.sourceFile, row.sourceUrl), " · author and license on source page")
      return
    }
    const root = "https://tatoeba.org/en/"
    const license = row.license.includes("NC") ? "by-nc" : "by"
    target.append(link("Tatoeba",root), " · ",
      link("DE " + row.author,root + "sentences/show/" + row.id), " · ",
      link("EN " + row.translator,root + "sentences/show/" + row.enId), " · ",
      link("CC BY 2.0 FR","https://creativecommons.org/licenses/by/2.0/fr/"), " · ",
      link("Voice " + row.speaker, root + "user/profile/" + row.speaker), " · ",
      link(row.license, "https://creativecommons.org/licenses/" + license + "/4.0/"))
  }
  return {
    async load() {
      let total = 0
      try {
        const response = await fetch(localSession ? "./library" : "./a1.tsv")
        if (!response.ok) throw new Error("Missing catalog")
        if (localSession) {
          const data = await response.json()
          catalog.push(...data.entries)
          total = data.total
        } else {
          catalog.push(...parseCatalog(await response.text()))
        }
      } catch { $("availability").textContent = "Couldn’t load the A1 catalog. The alphabet and two demos are available." }
      catalog.push(...alphabet)
      const installed = catalog.filter(row => row.topic !== "Demo").length
      $("libraryCount").textContent = count(installed)
      if (total > installed) $("availability").textContent = count(installed) + " of " + count(total) + " installed. Run npm --prefix shadowing run library:install and restart Echo."
      for (const key of ["topic","speaker"]) {
        for (const text of [...new Set(catalog.filter(row => key === "topic" || row.topic !== "Demo").map(row => row[key]))].sort(byName)) $(key).add(new Option(text,text))
      }
      if (!installed || demo) active = { ...blank, topic:"Demo" }
      queue = filterBy(active)
      if (!queue.length) {
        active = { ...blank }
        queue = filterBy(active)
      }
      const start = queue.find(i => catalog[i].id === prefs.id)
      return demo ? 0 : start ?? queue[0]
    },
    step(delta) {
      return queue[(queue.indexOf(current)+delta+queue.length)%queue.length]
    },
    select(i) {
      current = i
      const row = catalog[i]
      if (active.kind === "saved" && saved.has(row.id)) queue = filterBy(active)
      showPosition()
      mark($("save"),row)
      showSource(row)
      persist()
    }
  }
}
