const $ = id => document.getElementById(id)
const filters = ["topic", "speaker", "size", "kind"]
const labels = { ArrowLeft:"←", ArrowRight:"→", Escape:"Esc", Backspace:"⌫", PageUp:"PgUp", PageDown:"PgDn" }

export function markKey(control, key, label = labels[key] ?? key) {
  control.dataset.key = label
  control.setAttribute("aria-keyshortcuts",key)
}

// Keep native range semantics for keyboard and assistive tech. On a dial,
// relative dragging avoids a jump when the pointer first touches the knob.
export function setupDial(input, levels) {
  let drag
  input.oninput = levels
  input.onpointerdown = event => {
    event.preventDefault()
    input.focus({preventScroll:true})
    input.setPointerCapture(event.pointerId)
    drag = {value:+input.value, x:event.clientX, y:event.clientY}
  }
  input.onpointermove = event => {
    if (!drag || !input.hasPointerCapture(event.pointerId)) return
    input.value = drag.value + event.clientX - drag.x + drag.y - event.clientY
    levels()
  }
  input.onlostpointercapture = () => { drag = null }
}

function keyOverlay() {
  const button = $("help")
  let held
  function show(key) {
    held = key
    document.body.classList.toggle("showKeys",!!key)
    button.setAttribute("aria-pressed",!!key)
  }
  const hide = () => show(null)
  button.onpointerdown = event => {
    event.preventDefault()
    button.setPointerCapture(event.pointerId)
    show("pointer")
  }
  button.onlostpointercapture = button.onpointercancel = button.onpointerup = hide
  button.oncontextmenu = event => event.preventDefault()
  window.addEventListener("blur",hide)
  document.addEventListener("visibilitychange",hide)
  window.addEventListener("keyup",event => {
    // Shift can be released before the key that produced "?".
    if (held && (event.key === "?" || (event.code || event.key) === held)) hide()
  })
  return event => {
    if (event.key === "?" || (event.target === button && (event.key === "Enter" || event.key === " "))) {
      event.preventDefault()
      show(event.code || event.key)
      return true
    }
    return false
  }
}

function libraryKeys(event) {
  const {key,target} = event
  const rows = [...$("results").querySelectorAll("div > button:first-child")]
  const current = rows.indexOf(target)
  const shortcuts = {PageUp:"backPage", PageDown:"morePage", F2:"random", F4:"resetFilters"}
  if (/^[1-4]$/.test(key)) {
    event.preventDefault()
    $(filters[Number(key)-1]).focus()
    return
  }
  if (target.tagName === "SELECT" && key !== "/" && !key.startsWith("F")) return
  if (shortcuts[key]) {
    event.preventDefault()
    $(shortcuts[key]).click()
    if (key.startsWith("Page")) $("results").querySelector("button")?.focus()
    if (key === "F4") $("search").focus()
  } else if (target === $("search") && key === "Enter") {
    event.preventDefault()
    rows[0]?.click()
  } else if (key === "/" && target !== $("search")) {
    event.preventDefault()
    $("search").focus()
  } else if (key === "ArrowDown" || key === "ArrowUp") {
    event.preventDefault()
    const next = current + (key === "ArrowDown" ? 1 : -1)
    if (next < 0) $("search").focus()
    else rows[next]?.focus()
  } else if (current >= 0 && key.toLowerCase() === "b") {
    event.preventDefault()
    if (event.repeat) return
    target.nextElementSibling.click()
    if (!target.isConnected) ($("results").querySelector("button") ?? $("search")).focus()
  }
}

export function shortcuts({ escape, stop, trim }) {
  const reveal = keyOverlay()
  const actions = {
    L:"browse", B:"save", T:"translation", ArrowLeft:"prev", ArrowRight:"next",
    S:"shadow", D:"repeat", X:"split", M:"melody", O:"loop", A:"align",
    R:"listen", Y:"self", C:"compare", Space:"record", W:"words",
    F:"focus", Backspace:"discard", H:"monitor",
  }
  for (const [key,id] of Object.entries(actions)) {
    markKey($(id),key)
  }
  markKey($("monitorLabel"), "H")
  markKey($("ref"), "R")
  markKey($("clear"), "Escape")
  markKey($("help"), "?")
  markKey($("guideKnob"), "Shift+ArrowDown Shift+ArrowUp","⇧ ↓ ↑")
  markKey($("voiceKnob"), "ArrowDown ArrowUp","↓ ↑")
  for (const [key,id] of Object.entries({ Escape:"closeLibrary", F2:"random", F4:"resetFilters", PageUp:"backPage", PageDown:"morePage" })) {
    markKey($(id),key)
  }
  filters.forEach((id,i) => {
    const field = $(id)
    const wrap = document.createElement("div")
    field.before(wrap)
    wrap.append(field)
    markKey(wrap, String(i+1))
  })
  markKey($("search").parentElement,"/","/ Search · ↓ Results")
  markKey($("cancel"),"Escape")
  markKey($("enable"),"Enter")
  // Reserve native Space/arrow behavior when the user explicitly tabs to a control.
  let tabbed = false
  window.addEventListener("pointerdown", () => { tabbed = false })
  $("collection").addEventListener("close", () => { tabbed = false })
  window.addEventListener("keydown",event => {
    if (event.key === "Tab") tabbed = true
    if (event.isComposing || event.metaKey) return
    if (reveal(event) || event.altKey || event.ctrlKey) return
    if ($("collection").open) return libraryKeys(event)
    if ($("confirm").open) return
    if (document.querySelector("main").inert) return
    const {key, target} = event
    if (key === "Escape") {
      event.preventDefault()
      escape()
      return
    }
    if (tabbed && target.matches("input[type=range]") && key.startsWith("Arrow") && !event.shiftKey && target.matches(":focus-visible")) return
    if (key === "ArrowUp" || key === "ArrowDown") {
      event.preventDefault()
      const input = $(event.shiftKey ? "guideVolume" : "voiceVolume")
      input.value = +input.value + (key === "ArrowUp" ? 5 : -5)
      input.dispatchEvent(new Event("input"))
      return
    }
    const letter = key.length === 1 ? key.toUpperCase() : key
    const edges = {J:["start",-1],K:["start",1],U:["end",-1],I:["end",1]}
    if (edges[letter]) {
      event.preventDefault()
      trim(...edges[letter])
      return
    }
    const space = key === " "
    const control = /^[1-8]$/.test(key) ? $("sentence").children[Number(key)-1] : $(actions[space ? "Space" : letter])
    if (!control) return
    if (space && tabbed && target.matches("button, input[type=checkbox]") && !$("record").classList.contains("live")) return
    event.preventDefault()
    if (event.repeat || (space && stop())) return
    if (control.disabled || control.closest("[hidden]")) return
    tabbed = false
    control.click()
  })
}
