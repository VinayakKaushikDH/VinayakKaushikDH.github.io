import { fmt, escape as h } from "./catalog.js"

// The rank ruler, keyboard cursor and time slider all refer to the same words.
export function wall(root, words, state, act, view, history, save) {
  const dates = new Map()
  for (const [at, id, action] of history) {
    if (action === "gelöscht") dates.delete(id)
    if (action === "geprägt" || (action === "importiert" && state(id) === "deck")) dates.set(id, at)
  }
  const dated = words
    .map((w, index) => [dates.get(w.id), index])
    .filter(([date]) => date)
    .sort(([a], [b]) => a - b)
  const events = [...new Set(dated.map(([date]) => date))]
  const $ = (s) => root.querySelector(s)
  let active = Math.max(
      0,
      words.findIndex((w) => w.id === view.id),
    ),
    at = events.length
  view.size ??= 27
  root.innerHTML = `<section class="atlas">
   <div class="chartHead">
    <div class="legend"><span>Offen</span><span class="today">Heute</span><span class="deck">Geprägt</span><s>Ignoriert</s></div>
    <div id="mapNav">
    <label>Rang <input type="number" id="rank" min="1" max="5432" placeholder="1" aria-label="Zu Rang"></label>
    <button id="far" aria-label="Verkleinern">−</button><button id="near" aria-label="Vergrößern">+</button></div>
   </div>
   <div class="paperwall" tabindex="0" aria-label="Wortkarte · Mit Pfeiltasten bewegen, Plus und Minus zum Zoomen"></div>
   <div id="mapinfo" aria-live="polite"></div>
   <div class="timeline" ${!events.length ? "hidden" : ""}><button id="rewind" aria-label="Verlauf abspielen">▷</button><input type="range" min="0" max="${events.length}" value="${events.length}" aria-label="Verlauf"><output></output></div>
   </section>`
  const paper = $(".paperwall"),
    info = $("#mapinfo"),
    timeline = $(".timeline input")
  const day = (t) =>
    new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" })
  const status = (w) => {
    if (at === events.length) return state(w.id)
    return at && dates.get(w.id) <= events[at - 1] ? "deck" : "open"
  }
  const label = (w) => {
    const date = dates.get(w.id)
    return [
      w.rank ? "Nr. " + fmt(w.rank) : "",
      w.type ||
        {
          n: "Nomen",
          a: "Adjektiv",
          d: "Adverb",
          r: "Pronomen / Artikel",
          v: "Verb",
          p: "Präposition",
          c: "Konjunktion",
          e: "Eigenname",
        }[w.pos],
      w.hasAudio ? "Mit Ton" : "",
      date && status(w) === "deck" ? "Geprägt " + day(date) : status(w) === "ignored" ? "Ignoriert" : "",
    ]
      .filter(Boolean)
      .join(" · ")
  }
  const groups = []
  for (let i = 0; i < words.length; i += 100) {
    const spans = words
      .slice(i, i + 100)
      .map(
        (w, j) =>
          `<button tabindex="-1" data-n="${i + j}" data-pos="${w.pos}" class="lexeme ${status(w)}">${h(w.word)}</button>`,
      )
      .join(" ")
    groups.push(`<div class="passage"><small>${fmt(words[i].rank)}</small>${spans}</div>`)
  }
  paper.style.setProperty("--size", view.size + "px")
  paper.innerHTML = groups.join("")
  const items = paper.querySelectorAll(".lexeme")
  const start = document.querySelector("#tray:not([hidden]) #start")
  let deferred
  function remember() {
    view.top = paper.scrollTop
    clearTimeout(deferred)
    deferred = setTimeout(() => {
      save()
      deferred = null
    }, 200)
  }
  paper.onscroll = remember
  function flush() {
    if (deferred) save()
  }
  window.addEventListener("pagehide", flush)
  function inspect(index, scroll = false) {
    items[active]?.removeAttribute("aria-current")
    active = Math.max(0, Math.min(index, items.length - 1))
    const w = words[active],
      s = status(w)
    view.id = w.id
    items[active].setAttribute("aria-current", "true")
    $("#rank").placeholder = w.rank
    info.innerHTML = `<div><strong>${h(w.word)}</strong> <em lang="en">${h(w.gloss)}</em><small>${h(label(w))}</small></div>`
    if (scroll) {
      const target = items[active]
      const y = target.offsetTop
      if (y < paper.scrollTop + 5 || y + target.offsetHeight > paper.scrollTop + paper.clientHeight - 5)
        paper.scrollTop = y - paper.clientHeight * 0.35
    }
    if (scroll) remember()
    if (at === events.length && s !== "deck") {
      for (const [text, action] of [
        [s === "today" ? "Entfernen" : "+ Heute", "today"],
        [s === "ignored" ? "Zurückholen" : "Ignorieren", "ignored"],
      ]) {
        const b = document.createElement("button")
        b.textContent = text
        b.onclick = () => act(w.id, action)
        info.append(b)
      }
    }
    if (start) info.append(start)
  }
  function update(follow = false) {
    let count = 0
    words.forEach((w, i) => {
      const s = status(w)
      if (items[i].classList[1] !== s) items[i].className = "lexeme " + s
      if (s === "deck") count++
    })
    $("output").textContent =
      (at === events.length ? "Jetzt" : at ? day(events[at - 1]) : "Start") + " · " + fmt(count) + " geprägt"
    if (follow && at) {
      pinned = true
      inspect(dated.findLast(([date]) => date <= events[at - 1])[1], true)
    } else inspect(active)
  }
  let pinned = false
  paper.onpointermove = (e) => {
    if (e.pointerType === "mouse" && !pinned && e.target.matches(".lexeme") && +e.target.dataset.n !== active)
      inspect(+e.target.dataset.n)
  }
  paper.onclick = (e) => {
    if (!e.target.matches(".lexeme")) {
      pinned = false
      return
    }
    const n = +e.target.dataset.n
    pinned = !(active === n && pinned)
    inspect(n)
    remember()
    paper.focus({ preventScroll: true })
  }
  function jump() {
    if (!$("#rank").value) return
    const target = Number($("#rank").value)
    let best = 0
    words.forEach((w, i) => {
      if (Math.abs(w.rank - target) < Math.abs(words[best].rank - target)) best = i
    })
    $("#rank").value = ""
    pinned = true
    inspect(best, true)
    paper.focus({ preventScroll: true })
  }
  $("#rank").onchange = jump
  $("#rank").onkeydown = (e) => {
    if (e.key === "Enter") jump()
  }
  function scale(delta) {
    view.size = Math.min(50, Math.max(12, view.size + delta))
    paper.style.setProperty("--size", view.size + "px")
    inspect(active, true)
  }
  $("#far").onclick = () => scale(-5)
  $("#near").onclick = () => scale(5)
  paper.onwheel = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      scale(e.deltaY < 0 ? 3 : -3)
    }
  }
  paper.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const node = items[active]
    let index = active
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") index += e.key === "ArrowRight" ? 1 : -1
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const direction = e.key === "ArrowDown" ? 1 : -1
      const row = node.offsetTop + node.offsetHeight / 2
      for (let i = active + direction; items[i]; i += direction) {
        const y = items[i].offsetTop + items[i].offsetHeight / 2
        if (Math.abs(row - y) < view.size * 0.7) continue
        if (index !== active && Math.abs(items[index].offsetTop - items[i].offsetTop) > view.size * 0.7) break
        if (
          index === active ||
          Math.abs(items[i].offsetLeft - node.offsetLeft) <
            Math.abs(items[index].offsetLeft - node.offsetLeft)
        )
          index = i
      }
    } else if (e.key === "+" || e.key === "-") scale(e.key === "+" ? 5 : -5)
    else if (e.key === "Home") index = 0
    else if (e.key === "End") index = items.length - 1
    else if (e.key === "PageDown" || e.key === "PageUp") index += e.key === "PageDown" ? 100 : -100
    else if (e.key === "Escape") {
      pinned = false
      paper.blur()
    } else if ((e.key === " " || e.key === "i") && at === events.length) {
      if (!e.repeat) act(words[active].id, e.key === " " ? "today" : "ignored")
    } else return
    if (index !== active) {
      pinned = true
      inspect(index, true)
    }
    e.preventDefault()
    e.stopPropagation()
  }
  let timer
  function stop() {
    clearInterval(timer)
    timer = null
    $("#rewind").textContent = "▷"
  }
  timeline.oninput = () => {
    stop()
    at = +timeline.value
    update(true)
  }
  $("#rewind").onclick = () => {
    if (timer) {
      stop()
      return
    }
    $("#rewind").textContent = "Ⅱ"
    at = 0
    timeline.value = 0
    update()
    timer = setInterval(
      () => {
        at = Math.min(events.length, at + Math.ceil(events.length / 100))
        timeline.value = at
        update(true)
        if (at === events.length) stop()
      },
      Math.max(80, Math.min(600, 5000 / events.length)),
    )
  }
  paper.scrollTop = view.top || 0
  update()
  return () => {
    stop()
    start?.remove()
    clearTimeout(deferred)
    window.removeEventListener("pagehide", flush)
    view.top = paper.scrollTop
  }
}
