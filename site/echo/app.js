import { createLibrary } from "./library.js"
import { prepareGuide, voiceGain, resample, melody, wordMatches, focusFor, delayProbe, measureDelay } from "./analysis.js"
import { phrases, measure } from "./practice.js"
import { shortcuts, markKey } from "./keys.js"
import { loadSavedTake, removeTakeLocally, saveTakeLocally, readProgress, writeProgress } from "./storage.js"

const $ = id => document.getElementById(id)
// Only the local Node server injects a session token for optional recognition.
const session = location.hostname === "127.0.0.1" && document.querySelector('meta[name="session"]')?.content
if (session) {
  $("words").hidden = false
  $("timing").hidden = false
}
const paths = {
  books: "M3 4v16h4V4zM10 4v16h3V4zM16 5l3-1 3 15-3 1z",
  close: "M5 5l14 14m0-14L5 19",
  left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7",
  play: "M6 4l13 8-13 8z", stop: "M5 5h14v14H5z",
  mic: "M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4M9 22h6",
  translate: "M2 5h12M8 3v2M12 5Q10 14 3 16M5 9q2 4 6 6m1 6 5-12 5 12m-8-4h6",
  melody: "M2 15h4l3-10 5 15 3-10 2 5h3",
  split: "M10 4v16l-6-5H2V9h2zM14 4v16l6-5h2V9h-2z",
  loop: "M17 2l4 4-4 4m4-4H7a4 4 0 0 0-4 4v1m4 11-4-4 4-4m-4 4h14a4 4 0 0 0 4-4v-1",
  compare: "M3 7h17m-4-4 4 4-4 4m5 6H4m4-4-4 4 4 4",
  trash: "M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7",
}
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[name] + '"/></svg>'
for (const el of document.querySelectorAll("[data-icon]")) el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon))

const context = new AudioContext()
const referenceBus = context.createGain()
const voiceBus = context.createGain()
const monitorBus = context.createGain()
const pans = [context.createStereoPanner(), context.createStereoPanner()]
referenceBus.connect(pans[0]).connect(context.destination)
voiceBus.connect(pans[1]).connect(context.destination)
monitorBus.connect(context.destination)
let split = false
$("split").onclick = () => {
  split = !split
  $("split").setAttribute("aria-pressed", split)
  hint(split ? "Compare · reference left, your voice right. Use headphones." : "Compare · both voices centered.")
  saveProgress()
  levels()
}
const contours = new Map()
const savedProgress = readProgress()
let pitchView = savedProgress.pitchView === true, wordsEnabled = false
let selectedWord = Number.isInteger(savedProgress.selectedWord) && savedProgress.selectedWord >= 0
  ? savedProgress.selectedWord : null
const sourceBuffers = new Map()
const takes = new Map()
const library = createLibrary(phrases, change, stopPlayback, session)
let index = 0, mode = savedProgress.mode === "Repeat" ? "Repeat" : "Shadow"
let translated = savedProgress.translated === true, loop = savedProgress.loop === true
let range = Array.isArray(savedProgress.range) && savedProgress.range.length === 2 &&
  savedProgress.range.every(Number.isFinite) ? savedProgress.range : null
let playback = null, capture = null, pending = false
let workletReady = context.audioWorklet.addModule("./capture.js").then(() => true, () => false)
let calibration = savedProgress.calibration?.frames > 0 && typeof savedProgress.calibration.route === "string"
  ? savedProgress.calibration : null
split = savedProgress.split === true
if (Number.isFinite(+savedProgress.guideVolume)) $("guideVolume").value = Math.max(0, Math.min(100, +savedProgress.guideVolume))
if (Number.isFinite(+savedProgress.voiceVolume)) $("voiceVolume").value = Math.max(0, Math.min(100, +savedProgress.voiceVolume))
$("monitor").checked = savedProgress.monitor === true
const phrase = () => phrases[index]
const reference = () => sourceBuffers.get(index)
const take = () => takes.get(index)
const duration = () => reference()?.duration ?? 1
function saveProgress() {
  return writeProgress({
    id: phrase().id,
    mode,
    translated,
    loop,
    split,
    pitchView,
    selectedWord,
    range,
    calibration,
    guideVolume:$("guideVolume").value,
    voiceVolume:$("voiceVolume").value,
    monitor:$("monitor").checked,
  })
}
function saveTake(item, state) {
  const record = {
    id:item.id,
    sampleRate:state.buffer.sampleRate,
    samples:state.buffer.getChannelData(0),
    gain:state.gain,
    comparison:state.comparison,
    lag:state.lag,
    pitch:state.pitch,
    cut:state.cut,
    correction:state.correction,
    focus:state.focus,
    matches:state.matches,
    transcript:state.transcript,
    aligned:state.aligned,
  }
  return saveTakeLocally(record)
}
async function restoreTake(at) {
  if (takes.has(at)) return
  const item = phrases[at]
  const record = await loadSavedTake(item.id)
  if (!record || !record.samples?.length || !Number.isFinite(record.sampleRate)) return
  const samples = record.samples instanceof Float32Array ? record.samples : new Float32Array(record.samples)
  const buffer = context.createBuffer(1, samples.length, record.sampleRate)
  buffer.copyToChannel(samples, 0)
  const { id, sampleRate, samples:storedSamples, ...state } = record
  takes.set(at, { ...state, buffer })
}
const shift = voice => {
  if (capture || !take()?.aligned) return 0
  return Math.max(0, voice ? -take().lag : take().lag)
}
function levels() {
  const ref = $("guideVolume").value / 100
  const voice = $("voiceVolume").value / 100
  const shadow = capture && !capture.testing && mode === "Shadow"
  const mix = playback?.button === "compare"
  const spread = split && mix ? 1 : 0
  pans[0].pan.setTargetAtTime(-spread, context.currentTime, .008)
  pans[1].pan.setTargetAtTime(spread, context.currentTime, .008)
  const headroom = mix && !split ? 1 / Math.max(1, ref * .62 + voice * .72) : 1
  referenceBus.gain.setTargetAtTime(headroom * ref * (shadow ? .46 : .88), context.currentTime, .008)
  voiceBus.gain.setTargetAtTime(headroom * voice * .79, context.currentTime, .008)
  monitorBus.gain.setTargetAtTime(shadow && $("monitor").checked ? voice * .45 : 0, context.currentTime, .008)
  for (const id of ["guideVolume", "voiceVolume"]) {
    const input = $(id)
    input.style.setProperty("--level", input.value + "%")
    input.parentElement.querySelector("output").value = input.value + "%"
  }
}
$("guideVolume").oninput = $("voiceVolume").oninput = levels
$("guideVolume").onchange = $("voiceVolume").onchange = saveProgress
levels()
$("melody").onclick = () => {
  pitchView = !pitchView
  $("melody").setAttribute("aria-pressed", pitchView)
  hint(pitchView ? "Relative pitch · faint line shows the other voice." : defaultHint())
  saveProgress()
  draw()
}
$("align").onclick = () => {
  stopPlayback()
  range = selectedWord = null
  take().aligned = !take().aligned
  saveTake(phrase(), take()).catch(() => hint("Couldn’t save this alignment on the device."))
  saveProgress()
  hint(take().aligned ? "Estimated speech starts aligned for playback." : timingSummary())
  update()
}
const seconds = n => n.toFixed(2) + " s"
const milliseconds = frames => Math.round(frames * 1000 / context.sampleRate) + " ms"
function timingSummary() {
  const current = take()
  if (!current?.comparison) return "Compare both voices or select a word to replay."
  const ms = Math.round(current.lag * 1000)
  const onset = ms ? "First sound ≈ " + Math.abs(ms) + " ms " + (ms > 0 ? "later" : "earlier") : "First sounds line up"
  return onset + (current.correction == null ? " · uncalibrated" : " · " + milliseconds(current.correction) + " compensated")
}
let hintTimer
function hint(message) {
  clearTimeout(hintTimer)
  $("hint").textContent = message
  const idle = message === defaultHint()
  $("hint").classList.toggle("idle", idle)
  if (!idle && take() && !capture && !pending && !playback) {
    hintTimer = setTimeout(() => hint(defaultHint()), 5000)
  }
}
const defaultHint = () => take() ? timingSummary() : mode === "Shadow"
  ? "Speak along · " + seconds(duration())
  : "Listen first · then repeat for " + seconds(duration()) + "."

// Fit whole words into the space above the tracks. Only measure on a new
// sentence, a font change or a viewport resize, never on a playback frame.
function fitSentence() {
  const title = $("sentence")
  title.style.fontSize = ""
  let high = Math.floor(parseFloat(getComputedStyle(title).fontSize))
  let low = 12
  while (low < high) {
    const size = Math.ceil((low + high) / 2)
    title.style.fontSize = size + "px"
    if (title.scrollWidth > title.clientWidth || title.scrollHeight > title.clientHeight) high = size - 1
    else low = size
  }
  title.style.fontSize = low + "px"
}
new ResizeObserver(fitSentence).observe($("sentence"))
document.fonts.ready.then(fitSentence)

function update() {
  const locked = !!capture || pending
  const ready = !!reference()
  for (const id of ["prev", "next", "browse", "save", "shadow", "repeat", "loop", "words", "monitor", "delay"]) $(id).disabled = locked
  $("delay").textContent = calibration ? milliseconds(calibration.frames) : "Delay"
  $("delay").classList.toggle("active", !!calibration)
  $("listen").disabled = $("ref").disabled = !ready || locked
  $("self").disabled = $("compare").disabled = !take() || locked
  $("record").classList.toggle("live", !!capture)
  $("record").setAttribute("aria-pressed", !!capture)
  $("words").setAttribute("aria-pressed", wordsEnabled)
  $("record").disabled = !ready || pending
  $("record").innerHTML = icon(capture ? "stop" : "mic") + (capture ? "Cancel" : "Record")
  for (const [id, label] of [["listen","Listen"],["compare","Compare"]]) {
    const active = playback?.button === id
    $(id).setAttribute("aria-pressed", active)
    $(id).innerHTML = icon(active ? "stop" : $(id).dataset.icon) + (active ? "Stop" : label)
  }
  $("shadow").setAttribute("aria-pressed", mode === "Shadow")
  $("repeat").setAttribute("aria-pressed", mode === "Repeat")
  $("loop").setAttribute("aria-pressed", loop)
  $("split").setAttribute("aria-pressed", split)
  $("melody").setAttribute("aria-pressed", pitchView)
  if ($("sentence").langIndex !== index) {
    $("sentence").langIndex = index
    $("sentence").replaceChildren()
    phrase().de.split(" ").forEach((word, i) => {
      const button = document.createElement("button")
      markKey(button, String(i+1))
      button.textContent = word
      button.onclick = () => selectWord(i)
      if (i) $("sentence").append(" ")
      $("sentence").append(button)
    })
    fitSentence()
  }
  for (const word of $("sentence").children) word.disabled = !ready || locked
  $("translation").setAttribute("aria-expanded", translated)
  $("translation").querySelector("span").textContent = translated ? phrase().en : "Show translation"
  $("refTime").textContent = ready ? seconds(reference().duration) : "—"
  $("takeTime").textContent = capture ? "…" : take() ? seconds(take().buffer.duration) : "—"
  $("align").hidden = !take()?.comparison || locked
  $("align").setAttribute("aria-pressed", !!take()?.aligned)
  $("review").hidden = !take() || locked
  $("placeholder").hidden = !!take() || !!capture
  if (session) {
    showTimings(locked ? null : take()?.matches)
    for (const word of $("timing").children) word.disabled = !ready || locked
  }
  $("transcript").hidden = locked || !take()?.transcript
  $("transcript").textContent = $("transcript").title = take()?.transcript || ""
  if (take()) {
    const { focus } = take()
    $("summary").textContent = focus ? focus.text : "Too quiet. Move closer to the mic."
    if (focus?.word != null) {
      const label = document.createElement("strong")
      label.textContent = phrase().de.split(" ")[focus.word].replace(/[.,!?]/g, "") + " · "
      $("summary").prepend(label)
    }
    $("focus").hidden = !focus
  }
  levels()
  draw()
}

// Word bars share one scale. A blank comparison means the recognizer
// could not match this occurrence confidently enough for a time estimate.
function showTimings(matches) {
  const { times, de } = phrase()
  const key = matches ?? times
  if ($("timing").shown === key) return
  $("timing").shown = key
  const labels = de.replace(/[.,!?]/g, "").split(" ")
  const durations = labels.map((_,i) => {
    const w = matches?.[i]
    return w ? Math.round((w.end - w.start) * 1000) : null
  })
  const original = labels.map((_,i) => times[i+1] - times[i])
  const scale = Math.max(...original, ...durations)
  $("timing").replaceChildren()
  labels.forEach((text, i) => {
    const cell = document.createElement("button")
    markKey(cell, String(i+1))
    const word = document.createElement("span")
    word.textContent = text
    cell.append(word)
    cell.lang = "de"
    cell.onclick = () => selectWord(i)
    for (const ms of [original[i],durations[i]]) {
      const bar = document.createElement("i")
      bar.style.width = (ms ?? 0) * 100 / scale + "%"
      cell.append(bar)
    }
    const label = document.createElement("small")
    label.textContent = original[i] + (matches ? " / " + (durations[i] ?? "—") : "") + " ms"
    cell.append(label)
    cell.title = text + " · " + (matches ? "Reference / your estimate" : "Reference") + " · " + label.textContent
    $("timing").append(cell)
  })
}
function contour(ctx, points, y, height, width, offset, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 2.7
  ctx.lineJoin = "round"
  ctx.lineCap = "round"
  ctx.beginPath()
  let prev = null
  points.forEach((v,i) => {
    if (v !== null) {
      const x = (i / 100 + offset) * width / duration()
      const py = y - v * height / 26
      if (prev === null || Math.abs(v-prev) > 5) ctx.moveTo(x,py)
      else ctx.lineTo(x,py)
    }
    prev = v
  })
  ctx.stroke()
}
function drawTrack(ctx, samples, rate, y, height, width, color) {
  const stride = duration() * rate / width
  let peak = .001
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
  ctx.fillStyle = color
  const scale = height * .44 / peak
  // Use one physical pixel per sample bucket on narrow phone waveforms.
  const step = width < 500 ? width / ctx.canvas.width : 2
  for (let x = 0; x < width; x += step) {
    let low = 0, high = 0
    const end = Math.min(samples.length, Math.floor((x + step) * stride))
    for (let i = Math.floor(x * stride); i < end; i++) {
      low = Math.min(low, samples[i])
      high = Math.max(high, samples[i])
    }
    if (end > x * stride) ctx.fillRect(x, y - high * scale, Math.min(step, 1.6), Math.max(1, (high - low) * scale))
  }
}

function draw() {
  const canvas = $("wave")
  const rect = canvas.getBoundingClientRect()
  const width = rect.width, height = rect.height / 2
  if (!width || !height) return
  const ratio = devicePixelRatio
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * 2 * ratio)
  const ctx = canvas.getContext("2d")
  ctx.scale(canvas.width / width, canvas.height / (height * 2))
  const step = [.25,.5,1,2,5].find(s => s * width / duration() > 57) ?? 5
  $("ruler").replaceChildren()
  ctx.fillStyle = "#582a0538"
  for (let s = 0; s < duration(); s += step) {
    const x = width * s / duration()
    ctx.fillRect(Math.floor(x), 0, 1, height * 2)
    if (width - x < 42) continue
    const tick = document.createElement("span")
    tick.style.left = x + "px"
    tick.textContent = s.toFixed(step === .25 ? 2 : 1) + "s"
    $("ruler").append(tick)
  }
  for (const y of [.5,1,1.5]) {
    if (y === 1.5 && !take() && !capture) continue
    ctx.fillRect(0, y * height, width, 1)
  }
  ctx.save()
  ctx.translate(width * shift(false) / duration(),0)
  ctx.globalAlpha = pitchView ? .17 : 1
  if (reference()) drawTrack(ctx, reference().getChannelData(0), reference().sampleRate, height / 2, height, width, "#301e10")
  ctx.restore()
  ctx.save()
  ctx.translate(width * shift(true) / duration(),0)
  ctx.globalAlpha = pitchView && !capture ? .17 : 1
  const samples = capture ? capture.samples.subarray(0, capture.length) : take()?.buffer?.getChannelData(0)
  if (samples) drawTrack(ctx, samples, capture ? context.sampleRate : take().buffer.sampleRate, height * 1.5, height, width, "#8c3110")
  ctx.restore()
  if (pitchView && contours.has(index)) {
    const orig = contours.get(index).points
    const mine = capture ? [] : take()?.pitch.points ?? []
    for (const [y,ghost] of [[height/2,false],[height*1.5,true]]) {
      contour(ctx, orig, y, height, width, shift(false), ghost ? "#301e1055" : "#301e10")
      contour(ctx, mine, y, height, width, shift(true), ghost ? "#8c3110" : "#8c311055")
    }
  }
  showRange()
}

// A matched take can start later and last longer than the guide. Freeze
// both windows during playback, even if recognition finishes mid-word.
function matchedWindow() {
  const word = selectedWord == null ? null : take()?.matches?.[selectedWord]
  if (!word) return null
  const start = Math.max(0, word.start) + shift(true)
  const end = Math.min(duration(), word.end + shift(true))
  return start < end ? [start, end] : null
}

function cursor(time, elapsed = 0) {
  const match = playback ? playback.match : matchedWindow()
  const word = selectedWord != null
  $("cursor").hidden = word && playback?.button === "self"
  $("cursor").style.left = Math.min(100, 100 * time / duration()) + "%"
  $("takeCursor").hidden = !word || !take() || playback?.button === "listen"
  const voiceTime = match ? Math.min(match[1], match[0] + elapsed) : time
  $("takeCursor").style.left = 100 * voiceTime / duration() + "%"
  $("clock").textContent = seconds(playback?.button === "self" ? voiceTime : time)
  const t = (time - shift(false)) * 1000
  const times = phrase().times
  Array.from($("sentence").children).forEach((el,i) => {
    el.classList.toggle("current", !!(playback || capture) && (word ? selectedWord === i : t >= times[i] && t < times[i+1]))
  })
}
function showRange() {
  for (const id of ["sentence","timing"]) {
    Array.from($(id).children).forEach((el,i) => el.classList.toggle("mark", selectedWord === i))
  }
  $("plot").classList.toggle("word", selectedWord != null)
  $("takeSelection").hidden = selectedWord == null || !take()
  $("selection").hidden = $("clear").hidden = !range
  if (range) {
    const match = playback ? playback.match : matchedWindow()
    for (const [id, [start, end]] of [["selection", range], ["takeSelection", match ?? range]]) {
      $(id).style.left = start / duration() * 100 + "%"
      $(id).style.width = (end - start) / duration() * 100 + "%"
    }
  }
  if (!playback && !capture) cursor(range?.[0] ?? 0)
}
let anchor = null
function pointerTime(event) {
  const rect = $("plot").getBoundingClientRect()
  return Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * duration()
}
$("plot").onpointerdown = event => {
  if (capture || pending || !reference()) return
  stopPlayback()
  $("plot").setPointerCapture(event.pointerId)
  anchor = pointerTime(event)
  range = selectedWord = null
  showRange()
}
$("plot").onpointermove = event => {
  if (anchor === null) return
  const t = pointerTime(event)
  range = Math.abs(t - anchor) < .05 ? null : [Math.min(t, anchor), Math.max(t, anchor)]
  showRange()
}
$("plot").onpointerup = () => { anchor = null; saveProgress() }
$("plot").onlostpointercapture = () => { anchor = null; saveProgress() }
$("clear").onclick = () => { stopPlayback(); range = selectedWord = null; showRange(); saveProgress() }
new ResizeObserver(draw).observe($("plot"))

function playBuffer(buffer, when, offset, length, voice = false) {
  const source = context.createBufferSource()
  source.buffer = buffer
  const gain = context.createGain()
  gain.gain.value = voice ? take().gain : 1
  source.connect(gain).connect(voice ? voiceBus : referenceBus)
  source.start(when, offset, length)
  return source
}
function stopPlayback() {
  if (!playback) return
  const run = playback
  playback = null
  run.sources.forEach(source => source.stop())
  cancelAnimationFrame(run.frame)
  hint(defaultHint())
  update()
}

function selectWord(i) {
  stopPlayback()
  selectedWord = i
  const times = phrase().times
  const start = times[i]/1000, end = times[i+1]/1000
  const match = take()?.matches?.[i]
  if (take()?.aligned && (end + shift(false) > duration() || (match && match.end + shift(true) > duration()))) {
    take().aligned = false
    $("align").setAttribute("aria-pressed", false)
    saveTake(phrase(), take()).catch(() => hint("Couldn’t save this alignment on the device."))
  }
  range = [start + shift(false), Math.min(duration(), end + shift(false))]
  draw()
  saveProgress()
  play(take() ? "compare" : "listen")
}
$("focus").onclick = () => {
  const focus = take().focus
  if (focus.word != null) return selectWord(focus.word)
  stopPlayback()
  take().aligned = false
  saveTake(phrase(), take()).catch(() => hint("Couldn’t save this alignment on the device."))
  selectedWord = null
  range = [focus.range[0], Math.min(duration(), focus.range[1])]
  saveProgress()
  play("compare")
}

async function play(button) {
  const same = playback?.button === button
  stopPlayback()
  if (same || capture || pending) return
  await context.resume()
  if (playback || pending || capture || !reference() || (button !== "listen" && !take())) return
  const [offset, end] = range ?? [0, duration()]
  const match = matchedWindow()
  const voices = button === "compare" ? [false,true] : [button === "self"]
  const clips = voices.map(voice => {
    const buffer = voice ? take()?.buffer : reference()
    const delay = shift(voice)
    const [left, right] = voice && match ? match : [offset, end]
    const from = Math.max(0,left-delay)
    return { buffer, voice, from, wait: Math.max(0,delay-left), length: Math.min(buffer.duration,right-delay) - from }
  })
  if (clips.some(c => c.length <= 0)) return hint("Select a section with audio on both tracks or turn off Align starts.")
  function start() {
    // All tracks share one scheduled instant, including each new loop.
    const when = context.currentTime + .025
    const sources = clips.map(c => playBuffer(c.buffer, when + c.wait, c.from, c.length, c.voice))
    const run = playback = { sources, button, match }
    let remaining = sources.length
    for (const source of sources) source.onended = () => {
      if (playback !== run || --remaining) return
      cancelAnimationFrame(run.frame)
      if (loop) start()
      else { playback = null; update(); hint(defaultHint()) }
    }
    function tick() {
      const elapsed = Math.max(0, context.currentTime - when)
      cursor(Math.min(end, offset + elapsed), elapsed)
      run.frame = requestAnimationFrame(tick)
    }
    tick()
    const label = button === "compare" ? (split ? "Both voices · reference left, you right" : "Both voices") : button === "self" ? "Your take" : "Reference"
    const detail = selectedWord != null && take() ? (match ? " · estimated word match" : " · same time window") : ""
    hint(label + detail + (loop ? " · Looping" : " · Playing"))
    update()
  }
  start()
}
$("ref").onclick = $("listen").onclick = () => play("listen")
$("self").onclick = () => play("self")
$("compare").onclick = () => play("compare")
$("loop").onclick = () => { loop = !loop; saveProgress(); update() }

async function openMicrophone() {
  const devices = navigator.mediaDevices
  // Use Android's default input route from the first tap.
  if (/Android/.test(navigator.userAgent)) return devices.getUserMedia({ audio: true })
  try {
    return await devices.getUserMedia({ audio: {
      channelCount: 1, autoGainControl: false, echoCancellation: false, noiseSuppression: false,
    } })
  } catch (error) {
    // Some mobile audio routes only open with browser processing enabled.
    if (!["OverconstrainedError", "NotReadableError", "NotSupportedError", "AbortError"].includes(error.name)) throw error
    return devices.getUserMedia({ audio: true })
  }
}

function micError(error) {
  switch (error.name) {
    case "NotAllowedError":
    case "SecurityError":
      return /Android/.test(navigator.userAgent)
        ? "Allow mic access for this site in Chrome and for Chrome in Android settings."
        : "Microphone unavailable. Allow mic access in browser and device settings."
    case "NotFoundError": return "No microphone found. Connect a mic and retry."
    case "NotSupportedError": return "This browser cannot start the mic. Open Echo directly in Chrome."
    case "NotReadableError":
    case "AbortError": return "Mic could not start. Close other recording apps and retry."
    default: return "Microphone unavailable (" + error.name + "). Retry recording."
  }
}

async function microphoneHelp(error, retry) {
  const message = micError(error)
  hint(message)
  if (!["NotAllowedError","SecurityError","NotSupportedError"].includes(error.name)) return
  let state
  try {
    state = (await navigator.permissions.query({ name: "microphone" })).state
  } catch { /* Microphone permission queries are optional. */ }
  const blocked = state === "denied"
  const site = location.hostname
  let next = "Check microphone access for " + site + " in your browser and for the browser in your device settings."
  if (/Android/.test(navigator.userAgent)) {
    next = "In Chrome, open Settings → Site settings → Microphone. Allow sites to ask and unblock " + site +
      ". In Android, open Settings → Apps → Chrome → Permissions and allow Microphone. Check that the device mic switch is on."
  }
  if (window.self !== window.top || error.name === "NotSupportedError") {
    next = "Open " + location.host + location.pathname + " directly in Chrome or Safari and tap Record."
  }
  confirmFeature(blocked ? "Microphone blocked" : "Microphone didn’t open", next, retry, "Try again")
}

function setCalibration(value) {
  calibration = value
  saveProgress()
  update()
  hint(value ? "Next Shadow take · " + milliseconds(value.frames) + " delay correction" : "Delay correction off.")
}
$("resetDelay").onclick = () => setCalibration(null)
function clearDeviceDelay() {
  if (calibration) setCalibration(null)
}
navigator.mediaDevices?.addEventListener("devicechange", clearDeviceDelay)
context.addEventListener("sinkchange", clearDeviceDelay)
$("delay").onclick = () => {
  stopPlayback()
  const current = take()?.comparison ? "Last take · " + timingSummary() + ". " : ""
  const setting = calibration ? "Shadow correction · " + milliseconds(calibration.frames) + ". " : ""
  confirmFeature("Measure audio delay", current + setting +
    "Set a comfortable volume. Place one earpiece near your mic or use speakers. Stay quiet for four short sounds. The test stays in this tab and leaves your take intact.",
    () => record(true), "Test delay")
  $("resetDelay").hidden = !calibration
}
function finishTest(samples, route) {
  const result = measureDelay(samples, context.sampleRate)
  update()
  hint(defaultHint())
  if (!result) {
    confirmFeature("No reliable measurement",
      "The mic missed a sound or the timing varied. Move the earpiece closer, check the volume and try again. Your settings haven’t changed.",
      () => record(true), "Retry")
    return
  }
  const delay = milliseconds(result.frames)
  confirmFeature("Audio delay · " + delay,
    "All four measurements were within " + milliseconds(result.residual) + " of this estimate. Apply it to future Shadow takes in this tab? Retest after changing devices.",
    () => setCalibration({ frames:result.frames, route }), "Use " + delay)
}

async function record(testing = false) {
  if (capture) return cancelTake()
  stopPlayback()
  if (testing && !$("guideVolume").valueAsNumber) return hint("Raise the reference volume before testing delay.")
  if (!window.isSecureContext) return hint("Recording needs HTTPS. Open Echo on GitHub Pages.")
  if (!navigator.mediaDevices?.getUserMedia)
    return hint("Recording unsupported. Open Echo in an up-to-date browser.")
  range = selectedWord = null
  saveProgress()
  pending = true
  let stream
  try {
    // Ask immediately, before rendering or loading the recorder.
    const request = openMicrophone()
    const resumed = context.resume().then(() => true, () => false)
    update()
    hint("Waiting for microphone…")
    stream = await request
    if (!await resumed) throw new Error("Audio paused")
    if (!await workletReady) {
      workletReady = context.audioWorklet.addModule("./capture.js").then(() => true, () => false)
      if (!await workletReady) throw new Error("AudioWorklet unavailable")
    }
    if (document.hidden) {
      stream.getTracks().forEach(track => track.stop())
      hint("Recording cancelled while the tab was hidden.")
      return
    }
    const mic = context.createMediaStreamSource(stream)
    const rate = context.sampleRate
    const settings = stream.getAudioTracks()[0].getSettings()
    const route = JSON.stringify([settings.deviceId,settings.sampleRate,settings.echoCancellation,
      settings.noiseSuppression,settings.autoGainControl,context.sinkId,rate])
    if (calibration && calibration.route !== route) setCalibration(null)
    let ref = reference()
    if (testing) {
      const probe = delayProbe(rate)
      ref = context.createBuffer(1,probe.length,rate)
      ref.copyToChannel(probe,0)
    }
    const lead = testing ? .85 : .025
    const guideStart = Math.ceil((context.currentTime + lead) * rate)
    const repeat = !testing && mode === "Repeat"
    const correction = !testing && !repeat ? calibration?.frames : null
    // Let late microphone frames arrive without changing the saved take length.
    const start = guideStart + (repeat ? ref.length + Math.round(.55 * rate) : correction ?? 0)
    const node = new AudioWorkletNode(context, "capture", {
      processorOptions: { start, end: start + ref.length }
    })
    const session = capture = {
      stream, mic, node, testing, correction, route, source: playBuffer(ref, guideStart / rate, 0, ref.duration),
      samples: new Float32Array(ref.length), length: 0,
    }
    node.port.onmessage = ({ data }) => {
      if (capture !== session) return
      if (data.done) return finish()
      session.samples.set(data.samples, data.offset)
      session.length += data.samples.length
    }
    mic.connect(node).connect(context.destination)
    if (!testing && $("monitor").checked && mode === "Shadow") mic.connect(monitorBus)
    stream.getAudioTracks()[0].onended = () => { if (capture === session) cancelTake() }
    const deadline = Date.now() + 1000 * (start/rate - context.currentTime + ref.duration + 1)
    session.timer = setInterval(() => {
      const t = context.currentTime - start/rate
      const playing = context.currentTime - guideStart/rate
      if (t > ref.duration + .5 || Date.now() > deadline) return cancelTake()
      if (testing) return hint("Measuring delay · stay quiet")
      const guide = mode === "Shadow" ? playing : t
      $("takeTime").textContent = guide < 0 ? "Wait…" : seconds(Math.max(0, ref.duration - guide))
      hint(guide >= 0 ? "Recording · stops automatically" :
        mode === "Repeat" && playing < ref.duration ? "Listen first…" : "Starting…")
      cursor(guide < 0 ? Math.max(0, Math.min(playing,ref.duration)) : Math.min(guide,ref.duration))
      if (t >= 0) draw()
    }, 40)
  } catch (error) {
    if (capture) release()
    else stream?.getTracks().forEach(track => track.stop())
    if (stream) hint("Recorder setup failed (" + error.name + "). Retry or reload Echo.")
    else await microphoneHelp(error, () => record(testing))
  } finally {
    pending = false
    update()
  }
}
function release() {
  const session = capture
  capture = null
  clearInterval(session.timer)
  session.source.stop()
  session.stream.getTracks().forEach(track => track.stop())
  session.mic.disconnect()
  session.node.disconnect()
  session.node.port.close()
  return session
}
function cancelTake() {
  release()
  hint(take() ? "Cancelled · kept your previous take." : "Recording cancelled. No take saved.")
  update()
}
function forget() {
  take()?.checking?.abort()
  takes.delete(index)
}
function finish() {
  const { samples, length, testing, correction, route } = release()
  if (length !== samples.length) {
    hint("Microphone signal interrupted. Try again.")
    return update()
  }
  if (testing) return finishTest(samples, route)
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, samples.length, rate)
  buffer.copyToChannel(samples, 0)
  const gain = voiceGain(samples, rate)
  const normalized = samples.map(s => s * gain)
  const original = measure(reference().getChannelData(0), rate)
  const recorded = measure(normalized, rate)
  const pitch = melody(normalized, rate)
  const comparison = original && recorded && {
    reference: { ...original, ending: contours.get(index).ending },
    take: { ...recorded, ending: pitch.ending },
  }
  const lag = comparison ? recorded.start - original.start : 0
  const cut = !!comparison && recorded.start + recorded.spanMs / 1000 > duration() - .04
  forget()
  const current = { buffer, gain, comparison, lag, pitch, cut, correction }
  current.focus = focusFor(phrase(), current)
  takes.set(index, current)
  hint("Saving take on this device…")
  update()
  saveTake(phrase(), current).then(() => {
    if (take() === current) hint("Take saved on this device.")
  }).catch(() => {
    if (take() === current) hint("Take is in memory, but couldn’t be saved on this device.")
  })
  saveProgress()
  if (wordsEnabled && comparison) checkWords()
}
$("record").onclick = () => record()
document.addEventListener("visibilitychange", () => {
  if (document.hidden && capture) cancelTake()
})
window.addEventListener("pagehide", () => { if (capture) release(); stopPlayback() })
$("discard").onclick = async () => {
  stopPlayback()
  try {
    await removeTakeLocally(phrase().id)
    forget()
    range = selectedWord = null
    saveProgress()
    hint(defaultHint())
    update()
  } catch {
    hint("Couldn’t remove the saved take from this device.")
  }
}

function confirmFeature(title, text, enable, action = "Enable") {
  $("resetDelay").hidden = true
  $("confirmTitle").textContent = title
  $("confirmText").textContent = text
  $("enable").textContent = action
  $("confirm").returnValue = ""
  $("confirm").querySelector("form").onsubmit = event => {
    if (event.submitter !== $("enable")) return
    event.preventDefault()
    $("confirm").close()
    enable()
  }
  $("confirm").showModal()
}
$("monitor").onchange = () => {
  if (!$("monitor").checked) { saveProgress(); return levels() }
  $("monitor").checked = false
  confirmFeature("Use headphones first", "This plays your live microphone during Shadow. Start with low headphone volume to avoid feedback. Bluetooth can add a delay.", () => {
    $("monitor").checked = true
    saveProgress()
    levels()
  })
}
$("words").onclick = () => {
  if (!session) return
  if (wordsEnabled) {
    wordsEnabled = false
    for (const t of takes.values()) t.checking?.abort()
    update()
    return
  }
  confirmFeature("Check words on this Mac", "For this tab, send the current and future takes to the local Echo server on 127.0.0.1. Vosk estimates German words and timings in memory. Click Word check again to stop.", () => {
    wordsEnabled = true
    update()
    if (take()?.comparison && !take().matches) checkWords()
  })
}
async function checkWords() {
  const current = take(), target = phrase()
  current.checking = new AbortController()
  current.transcript = "Checking words locally…"
  update()
  try {
    const pcm = resample(current.buffer.getChannelData(0), current.buffer.sampleRate, 16000)
    const raw = Int16Array.from(pcm, n => Math.round(n * current.gain * 32767))
    const response = await fetch("./words", {
      method: "POST", body: raw, signal: current.checking.signal,
      headers: { "Content-Type": "application/octet-stream", "X-Session": session },
    })
    if (!response.ok) throw new Error()
    const result = await response.json()
    current.matches = wordMatches(target, result)
    current.focus = focusFor(target, current)
    const count = current.matches.filter(Boolean).length
    current.transcript = result.length ? count + "/" + current.matches.length + " matched · " +
      result.map(w => w.word).join(" ") : "No clear words detected."
  } catch (error) {
    current.transcript = error.name === "AbortError" ? "" : "Word check unavailable. See the local setup instructions."
  } finally {
    current.checking = null
    update()
    if (takes.get(phrases.indexOf(target)) === current) {
      saveTake(target, current).catch(() => {
        if (takes.get(phrases.indexOf(target)) === current) hint("Word check finished, but couldn’t update the saved take.")
      })
    }
  }
}

async function change(next, restoring = false) {
  stopPlayback()
  if (!restoring) {
    range = selectedWord = null
    translated = false
  }
  index = next
  library.select(index)
  const key = index
  saveProgress()
  update()
  hint("Loading reference…")
  try {
    if (!reference()) {
      const { id, topic } = phrase()
      const response = await fetch(topic === "Demo" ? "./" + id + ".wav" : phrase().audioUrl ?? "./audio/" + id + ".mp3")
      if (!response.ok) throw new Error("Recording unavailable")
      const decoded = await context.decodeAudioData(await response.arrayBuffer())
      if (phrase().audioUrl) {
        phrase().ms = decoded.duration * 1000
        phrase().times = [0, phrase().ms]
      }
      const audio = topic === "Demo" ? decoded : prepareGuide(context, decoded)
      if (index !== key) return
      if (sourceBuffers.size >= 12) {
        const oldest = sourceBuffers.keys().next().value
        sourceBuffers.delete(oldest)
        contours.delete(oldest)
      }
      sourceBuffers.set(key, audio)
      contours.set(key, melody(audio.getChannelData(0), audio.sampleRate))
    }
  } catch {
    if (key === index) hint("Couldn’t load the recording. Reload to try again.")
    return
  }
  try {
    await restoreTake(key)
  } catch {
    if (key === index) hint("Couldn’t restore this take from local storage.")
    return
  }
  if (key === index) { update(); hint(defaultHint()) }
}
$("prev").onclick = () => change(library.step(-1))
$("next").onclick = () => change(library.step(1))
$("translation").onclick = () => { translated = !translated; saveProgress(); update() }
for (const value of ["Shadow", "Repeat"]) {
  $(value.toLowerCase()).onclick = () => { mode = value; saveProgress(); update(); hint(defaultHint()) }
}
shortcuts({
  escape() {
    if (capture) cancelTake()
    else if (!pending) $("clear").click()
  },
  stop() {
    if (!playback) return false
    stopPlayback()
    return true
  },
  trim(edge, direction) {
    if (capture || pending || !reference()) return
    stopPlayback()
    selectedWord = null
    const [start, end] = range ?? [0, duration()]
    const bound = (n, min, max) => Math.min(max, Math.max(min, n))
    range = edge === "start"
      ? [bound(start + direction * .05, 0, end - .05), end]
      : [start, bound(end + direction * .05, start + .05, duration())]
    saveProgress()
    showRange()
    hint("Selection · " + seconds(range[0]) + " – " + seconds(range[1]))
  },
})
const initial = await library.load()
const restoreView = savedProgress.id === phrases[initial].id
if (!restoreView) {
  range = selectedWord = null
  translated = false
} else if (selectedWord != null && selectedWord >= phrases[initial].times.length - 1) {
  selectedWord = null
  range = null
}
document.querySelector("main").inert = false
await change(initial, true)
saveProgress()
