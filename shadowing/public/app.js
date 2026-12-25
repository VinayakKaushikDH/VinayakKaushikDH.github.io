import { createLibrary } from "./library.js"
import { prepareGuide, voiceGain, resample, melody, wordMatches, focusFor } from "./analysis.js"
import { phrases, measure, evidence, report } from "./practice.js"

const $ = id => document.getElementById(id)
const paths = {
  books: "M3 4v16h4V4zM10 4v16h3V4zM16 5l3-1 3 15-3 1z",
  close: "M5 5l14 14m0-14L5 19",
  left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7",
  play: "M6 4l13 8-13 8z", stop: "M5 5h14v14H5z",
  mic: "M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4M9 22h6",
  translate: "M2 5h12M8 3v2M12 5Q10 14 3 16M5 9q2 4 6 6m1 6 5-12 5 12m-8-4h6",
  shadow: "M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4",
  repeat: "M3 5l9 7-9 7zM16 5v14m5-14v14",
  loop: "M17 2l4 4-4 4m4-4H7a4 4 0 0 0-4 4v1m4 11-4-4 4-4m-4 4h14a4 4 0 0 0 4-4v-1",
  compare: "M3 7h17m-4-4 4 4-4 4m5 6H4m4-4-4 4 4 4",
  keys: "M2 5h20v14H2zM6 9h.2M10 9h.2M14 9h.2M18 9h.2M6 12h.2M10 12h.2M14 12h.2M18 12h.2M8 15h8",
  trash: "M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7",
  spark: "M10 3q0 9 8 10-8 1-8 9-1-8-8-9 7-1 8-10zM19 2v6m-3-3h6",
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
  levels()
}
const contours = new Map()
let pitchView = false, wordsEnabled = false, selectedWord = null
const sourceBuffers = new Map()
const takes = new Map()
const library = createLibrary(phrases, change, stopPlayback)
let index = 0, mode = "Shadow", translated = false, loop = false
let range = null, playback = null, capture = null, pending = false, workletReady
const phrase = () => phrases[index]
const reference = () => sourceBuffers.get(index)
const take = () => takes.get(index)
const duration = () => reference()?.duration ?? 1
const shift = voice => {
  if (capture || !take()?.aligned) return 0
  return Math.max(0, voice ? -take().lag : take().lag)
}
function levels() {
  const ref = $("guideVolume").value / 100
  const voice = $("voiceVolume").value / 100
  const shadow = capture && mode === "Shadow"
  const mix = playback?.button === "compare"
  const spread = split && mix ? 1 : 0
  pans[0].pan.setTargetAtTime(-spread, context.currentTime, .008)
  pans[1].pan.setTargetAtTime(spread, context.currentTime, .008)
  const headroom = mix && !split ? 1 / Math.max(1, ref * .62 + voice * .72) : 1
  referenceBus.gain.setTargetAtTime(headroom * ref * (shadow ? .46 : .88), context.currentTime, .008)
  voiceBus.gain.setTargetAtTime(headroom * voice * .79, context.currentTime, .008)
  monitorBus.gain.setTargetAtTime(shadow && $("monitor").checked ? voice * .45 : 0, context.currentTime, .008)
  for (const id of ["guideVolume", "voiceVolume"]) $(id).title = $(id).value + "%"
}
$("guideVolume").oninput = $("voiceVolume").oninput = levels
levels()
$("melody").onclick = () => {
  pitchView = !pitchView
  $("melody").setAttribute("aria-pressed", pitchView)
  hint(pitchView ? "Relative pitch · faint line shows the other voice." : defaultHint())
  draw()
}
$("align").onclick = () => {
  stopPlayback()
  range = selectedWord = null
  take().aligned = !take().aligned
  hint(take().aligned ? "Estimated speech starts aligned for playback." : "Original timing including device delay.")
  update()
}
const seconds = n => n.toFixed(2) + " s"
const hint = message => { $("hint").textContent = message }
const defaultHint = () => mode === "Shadow"
  ? "Speak along · stops after " + seconds(duration()) + ". Tap a word to listen."
  : "Listen first · then repeat for " + seconds(duration()) + "."

function update() {
  const locked = !!capture || pending
  const ready = !!reference()
  for (const id of ["prev", "next", "browse", "save", "shadow", "repeat", "loop", "help", "words", "monitor"]) $(id).disabled = locked
  $("listen").disabled = $("ref").disabled = !ready || locked
  $("self").disabled = $("compare").disabled = !take() || locked
  $("record").classList.toggle("live", !!capture)
  $("words").setAttribute("aria-pressed", wordsEnabled)
  $("record").disabled = !ready || pending
  $("record").innerHTML = icon(capture ? "stop" : "mic") + (capture ? "Cancel" : "Record") + "<kbd>Space</kbd>"
  for (const [id, label] of [["listen","Listen"],["compare","Compare"]]) {
    const active = playback?.button === id
    $(id).innerHTML = icon(active ? "stop" : $(id).dataset.icon) + (active ? "Stop" : label) + "<kbd>" + (id === "listen" ? "R" : "C") + "</kbd>"
  }
  $("shadow").setAttribute("aria-pressed", mode === "Shadow")
  $("repeat").setAttribute("aria-pressed", mode === "Repeat")
  $("loop").setAttribute("aria-pressed", loop)
  if ($("sentence").langIndex !== index) {
    $("sentence").langIndex = index
    $("sentence").replaceChildren()
    phrase().de.split(" ").forEach((word, i) => {
      const button = document.createElement("button")
      button.textContent = word
      button.onclick = () => selectWord(i)
      if (i) $("sentence").append(" ")
      $("sentence").append(button)
    })
  }
  for (const word of $("sentence").children) word.disabled = !ready || locked
  $("translation").setAttribute("aria-expanded", translated)
  $("translation").querySelector("span").textContent = translated ? phrase().en : "Show translation"
  $("refTime").textContent = ready ? seconds(reference().duration) : "—"
  $("takeTime").textContent = capture ? "…" : take() ? seconds(take().buffer.duration) : "—"
  $("align").hidden = !take()?.data || locked
  $("align").setAttribute("aria-pressed", !!take()?.aligned)
  $("review").hidden = !take() || locked
  $("placeholder").hidden = !!take() || !!capture
  if (take()) {
    showTimings(take().matches)
    const { data, cue, request, focus, transcript, checking } = take()
    $("summary").textContent = focus ? focus.text : "Too little signal. Try moving closer to the microphone."
    if (focus?.word != null) {
      const label = document.createElement("strong")
      label.textContent = phrase().de.split(" ")[focus.word].replace(/[.,!?]/g, "") + " · "
      $("summary").prepend(label)
    }
    $("focus").hidden = !focus
    $("coach").disabled = !data || !!request || !!checking
    $("transcript").hidden = !transcript
    $("transcript").textContent = transcript || ""
    $("cue").hidden = !cue
    $("cue").textContent = cue || ""
  }
  levels()
  draw()
}

// Word bars share one scale. A blank comparison means the recognizer
// could not match this occurrence confidently enough for a time estimate.
function showTimings(matches) {
  $("timing").hidden = !matches?.some(Boolean)
  if ($("timing").hidden || $("timing").shown === matches) return
  $("timing").shown = matches
  const { times, de } = phrase()
  const labels = de.replace(/[.,!?]/g, "").split(" ")
  const durations = matches.map(w => w ? Math.round((w.end - w.start) * 1000) : null)
  const original = labels.map((_,i) => times[i+1] - times[i])
  const scale = Math.max(...original, ...durations)
  $("timing").replaceChildren()
  labels.forEach((text, i) => {
    const cell = document.createElement("button")
    cell.textContent = text
    cell.lang = "de"
    cell.onclick = () => selectWord(i)
    for (const ms of [original[i],durations[i]]) {
      const bar = document.createElement("i")
      bar.style.width = (ms ?? 0) * 100 / scale + "%"
      cell.append(bar)
    }
    const label = document.createElement("small")
    label.textContent = original[i] + " / " + (durations[i] ?? "—") + " ms"
    cell.append(label)
    cell.title = "Reference / your estimated word length"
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
  for (let x = 0; x < width; x += 2) {
    let low = 0, high = 0
    const end = Math.min(samples.length, Math.floor((x + 2) * stride))
    for (let i = Math.floor(x * stride); i < end; i++) {
      low = Math.min(low, samples[i])
      high = Math.max(high, samples[i])
    }
    if (end > x * stride) ctx.fillRect(x, y - high * scale, 1.6, Math.max(1, (high - low) * scale))
  }
}

function draw() {
  const canvas = $("wave")
  const width = canvas.clientWidth, height = canvas.clientHeight / 2
  const ratio = devicePixelRatio
  canvas.width = width * ratio
  canvas.height = height * 2 * ratio
  const ctx = canvas.getContext("2d")
  ctx.scale(ratio, ratio)
  const step = [.25,.5,1,2,5].find(s => s * width / duration() > 57) ?? 5
  $("ruler").replaceChildren()
  ctx.fillStyle = "#202935"
  for (let s = 0; s < duration(); s += step) {
    const x = width * s / duration()
    ctx.fillRect(Math.floor(x), 0, 1, height * 2)
    if (width - x < 42) continue
    const tick = document.createElement("span")
    tick.style.left = x + "px"
    tick.textContent = s.toFixed(step === .25 ? 2 : 1) + "s"
    $("ruler").append(tick)
  }
  for (const y of [.5,1,1.5]) ctx.fillRect(0, y * height, width, 1)
  ctx.save()
  ctx.translate(width * shift(false) / duration(),0)
  ctx.globalAlpha = pitchView ? .17 : 1
  if (reference()) drawTrack(ctx, reference().getChannelData(0), reference().sampleRate, height / 2, height, width, "#70dcff")
  ctx.restore()
  ctx.save()
  ctx.translate(width * shift(true) / duration(),0)
  ctx.globalAlpha = pitchView && !capture ? .17 : 1
  const samples = capture ? capture.samples.subarray(0, capture.length) : take()?.buffer?.getChannelData(0)
  if (samples) drawTrack(ctx, samples, context.sampleRate, height * 1.5, height, width, "#ff947b")
  ctx.restore()
  if (pitchView && contours.has(index)) {
    const orig = contours.get(index).points
    const mine = capture ? [] : take()?.pitch.points ?? []
    for (const [y,ghost] of [[height/2,false],[height*1.5,true]]) {
      contour(ctx, orig, y, height, width, shift(false), ghost ? "#70dcff55" : "#70dcff")
      contour(ctx, mine, y, height, width, shift(true), ghost ? "#ff947b" : "#ff947b55")
    }
  }
  showRange()
}

function cursor(time) {
  $("cursor").style.left = Math.min(100, 100 * time / duration()) + "%"
  $("clock").textContent = seconds(time)
  const t = (time - shift(false)) * 1000
  const times = phrase().times
  Array.from($("sentence").children).forEach((el,i) => {
    el.classList.toggle("current", !!(playback || capture) && t >= times[i] && t < times[i+1])
  })
}
function showRange() {
  Array.from($("sentence").children).forEach((el,i) => el.classList.toggle("mark", selectedWord === i))
  $("selection").hidden = $("clear").hidden = !range
  if (range) {
    $("selection").style.left = range[0] / duration() * 100 + "%"
    $("selection").style.width = (range[1] - range[0]) / duration() * 100 + "%"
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
$("plot").onlostpointercapture = () => { anchor = null }
$("clear").onclick = () => { stopPlayback(); range = selectedWord = null; showRange() }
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
  range = [Math.max(0,times[i]/1000 - .06 + shift(false)), Math.min(duration(), times[i+1]/1000 + .07 + shift(false))]
  if (range[0] >= range[1]) {
    take().aligned = false
    return selectWord(i)
  }
  showRange()
  play(take() ? "compare" : "listen")
}
$("focus").onclick = () => {
  const focus = take().focus
  if (focus.word != null) return selectWord(focus.word)
  stopPlayback()
  take().aligned = false
  selectedWord = null
  range = [focus.range[0], Math.min(duration(), focus.range[1])]
  play("compare")
}

async function play(button) {
  const same = playback?.button === button
  stopPlayback()
  if (same || capture || pending) return
  await context.resume()
  if (playback || pending || capture || !reference() || (button !== "listen" && !take())) return
  const [offset, end] = range ?? [0, duration()]
  const match = selectedWord == null ? null : take()?.matches?.[selectedWord]
  const voices = button === "compare" ? [false,true] : [button === "self"]
  const clips = voices.map(voice => {
    const buffer = voice ? take()?.buffer : reference()
    const delay = shift(voice)
    if (voice && match) {
      const from = Math.max(0,match.start - .06)
      return { buffer, voice, from, wait:0, length: Math.min(buffer.duration,match.end+.07)-from }
    }
    return { buffer, voice, from: Math.max(0,offset-delay), wait: Math.max(0,delay-offset),
      length: Math.min(buffer.duration,end-delay) - Math.max(0,offset-delay) }
  })
  if (clips.some(c => c.length <= 0)) return hint("Select a section with audio on both tracks or turn off Align starts.")
  function start() {
    // All tracks share one scheduled instant, including each new loop.
    const when = context.currentTime + .025
    const sources = clips.map(c => playBuffer(c.buffer, when + c.wait, c.from, c.length, c.voice))
    const run = playback = { sources, button }
    let remaining = sources.length
    for (const source of sources) source.onended = () => {
      if (playback !== run || --remaining) return
      cancelAnimationFrame(run.frame)
      if (loop) start()
      else { playback = null; update(); hint(defaultHint()) }
    }
    function tick() {
      cursor(Math.min(end, offset + Math.max(0, context.currentTime - when)))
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
$("loop").onclick = () => { loop = !loop; update() }

async function record() {
  if (capture) return cancelTake()
  stopPlayback()
  range = selectedWord = null
  pending = true
  update()
  hint("Waiting for microphone…")
  let stream
  try {
    await context.resume()
    workletReady ??= context.audioWorklet.addModule("/capture.js")
    await workletReady
    stream = await navigator.mediaDevices.getUserMedia({ audio: {
      channelCount: 1, autoGainControl: false, echoCancellation: false, noiseSuppression: false,
    } })
    if (document.hidden) {
      stream.getTracks().forEach(track => track.stop())
      hint("Recording cancelled while the tab was hidden.")
      return
    }
    const mic = context.createMediaStreamSource(stream)
    const ref = reference()
    const rate = context.sampleRate
    const lead = mode === "Shadow" ? .85 : .12
    const guideStart = Math.ceil((context.currentTime + lead) * rate)
    const start = guideStart + (mode === "Repeat" ? ref.length + Math.round(.55 * rate) : 0)
    const node = new AudioWorkletNode(context, "capture", {
      processorOptions: { start, end: start + ref.length }
    })
    const session = capture = {
      stream, mic, node, source: playBuffer(ref, guideStart / rate, 0, ref.duration),
      samples: new Float32Array(ref.length), length: 0,
    }
    node.port.onmessage = ({ data }) => {
      if (capture !== session) return
      if (data.done) return finish()
      session.samples.set(data.samples, data.offset)
      session.length += data.samples.length
    }
    mic.connect(node).connect(context.destination)
    if ($("monitor").checked && mode === "Shadow") mic.connect(monitorBus)
    stream.getAudioTracks()[0].onended = () => { if (capture === session) cancelTake() }
    const deadline = Date.now() + 1000 * (start/rate - context.currentTime + ref.duration + 1)
    session.timer = setInterval(() => {
      const t = context.currentTime - start/rate
      const playing = context.currentTime - guideStart/rate
      if (t > ref.duration + .5 || Date.now() > deadline) return cancelTake()
      $("takeTime").textContent = t < 0 ? "Wait…" : seconds(Math.max(0, ref.duration - t))
      hint(t >= 0 ? "Recording · stops automatically" :
        mode === "Repeat" && playing < ref.duration ? "Listen first…" : "Get ready · " + seconds(-t))
      cursor(t < 0 ? Math.max(0, Math.min(playing,ref.duration)) : t)
      if (t >= 0) draw()
    }, 40)
  } catch {
    if (capture) release()
    else stream?.getTracks().forEach(track => track.stop())
    hint("Microphone unavailable. Allow microphone access in your browser and try again.")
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
  take()?.request?.abort()
  take()?.checking?.abort()
  takes.delete(index)
}
function finish() {
  const { samples, length } = release()
  if (length !== samples.length) {
    hint("Microphone signal interrupted. Try again.")
    return update()
  }
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, samples.length, rate)
  buffer.copyToChannel(samples, 0)
  const gain = voiceGain(samples, rate)
  const normalized = samples.map(s => s * gain)
  const original = measure(reference().getChannelData(0), rate)
  const recorded = measure(normalized, rate)
  const pitch = melody(normalized, rate)
  const data = original && recorded && evidence(phrase().id, mode,
    { ...original, ending: contours.get(index).ending }, { ...recorded, ending: pitch.ending })
  const lag = data ? recorded.start - original.start : 0
  const cut = !!data && recorded.start + recorded.spanMs / 1000 > duration() - .04
  forget()
  const current = { buffer, gain, data, lag, pitch, cut, gap: recorded?.gap }
  current.focus = focusFor(phrase(), current)
  takes.set(index, current)
  hint("Compare both voices together · R for reference · Y for yours")
  update()
  if (wordsEnabled && data) checkWords()
}
$("record").onclick = record
document.addEventListener("visibilitychange", () => {
  if (document.hidden && capture) cancelTake()
})
window.addEventListener("pagehide", () => { if (capture) release(); stopPlayback() })
$("discard").onclick = () => {
  stopPlayback()
  forget()
  range = selectedWord = null
  hint(defaultHint())
  update()
}

function confirmFeature(title, text, enable) {
  $("confirmTitle").textContent = title
  $("confirmText").textContent = text
  $("confirm").returnValue = ""
  $("confirm").onclose = () => { if ($("confirm").returnValue === "enable") enable() }
  $("confirm").showModal()
}
$("monitor").onchange = () => {
  if (!$("monitor").checked) return levels()
  $("monitor").checked = false
  confirmFeature("Use headphones first", "This plays your live microphone during Shadow. Start with low headphone volume to avoid feedback. Bluetooth can add a delay.", () => {
    $("monitor").checked = true
    levels()
  })
}
$("words").onclick = () => {
  if (wordsEnabled) {
    wordsEnabled = false
    for (const t of takes.values()) t.checking?.abort()
    update()
    return
  }
  confirmFeature("Check words on this Mac", "For this tab, send the current and future takes to the local Echo server on 127.0.0.1. Vosk estimates German words and timings in memory. No audio goes to Codex. Click Word check again to stop.", () => {
    wordsEnabled = true
    update()
    if (take()?.data && !take().matches) checkWords()
  })
}
async function post(path, type, body, signal) {
  const response = await fetch(path, { method:"POST", body, signal,
    headers: { "Content-Type": type, "X-Session": document.querySelector('meta[name="session"]').content },
  })
  if (!response.ok) throw new Error()
  return response.json()
}
async function checkWords() {
  const current = take(), target = phrase()
  current.checking = new AbortController()
  current.transcript = "Checking words locally…"
  update()
  try {
    const pcm = resample(current.buffer.getChannelData(0), context.sampleRate, 16000)
    const raw = Int16Array.from(pcm, n => Math.round(n * current.gain * 32767))
    const result = await post("/words", "application/octet-stream", raw, current.checking.signal)
    current.matches = wordMatches(target, result)
    current.focus = focusFor(target, current)
    const count = current.matches.filter(Boolean).length
    current.transcript = result.length ? "Local transcript · " + result.map(w => w.word).join(" ") +
      " · Matched " + count + " of " + current.matches.length + " words. Tap a word to compare." : "No clear words detected."
  } catch (error) {
    current.transcript = error.name === "AbortError" ? "" : "Word check unavailable. See the local setup instructions."
  } finally {
    current.checking = null
    update()
  }
}

$("coach").onclick = () => {
  const { data, matches, cut } = take()
  const words = matches?.map(w => w ? Math.round((w.end - w.start) * 1000) : null)
  const payload = report(data, words, cut)
  const describe = m => m.spanMs + " ms span, " + m.quietMs + " ms gap, pitch " + (m.ending == null ? "unknown" : m.ending + " st")
  const labels = phrase().de.split(" ")
  const lines = [phrase().de, data.mode, "Reference · " + describe(data.reference), "You · " + describe(data.take),
    cut ? "Activity at cutoff" : "No activity at cutoff"]
  const times = phrase().times
  labels.forEach((word,i) => lines.push(word + " · " + (times[i+1]-times[i]) + " / " + (payload.words?.[i] ?? "—") + " ms"))
  $("preview").textContent = lines.join("\n")
  $("consent").returnValue = ""
  $("consent").onclose = () => { if ($("consent").returnValue === "send") askCoach(take(), payload) }
  $("consent").showModal()
}
async function askCoach(current, payload) {
  current.request = new AbortController()
  current.cue = "Codex is preparing a practice drill…"
  update()
  try {
    current.cue = (await post("/coach", "application/json", JSON.stringify(payload), current.request.signal)).cue
  } catch {
    current.cue = "No drill returned. Check that Codex is signed in and try again."
  } finally {
    current.request = null
    update()
  }
}
async function change(next) {
  stopPlayback()
  range = selectedWord = null
  translated = false
  index = next
  library.select(index)
  const key = index
  update()
  hint("Loading reference…")
  try {
    if (!reference()) {
      const { id, topic } = phrase()
      const response = await fetch(topic === "Demo" ? "/" + id + ".wav" : "/audio/" + id + ".mp3")
      if (!response.ok) throw new Error("Recording unavailable")
      const decoded = await context.decodeAudioData(await response.arrayBuffer())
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
    if (key === index) { update(); hint(defaultHint()) }
  } catch {
    if (key === index) hint("Couldn’t load the recording. Reload to try again.")
  }
}
$("prev").onclick = () => change(library.step(-1))
$("next").onclick = () => change(library.step(1))
$("translation").onclick = () => { translated = !translated; update() }
$("help").onclick = () => $("guide").showModal()
for (const value of ["Shadow", "Repeat"]) {
  $(value.toLowerCase()).onclick = () => { mode = value; update(); hint(defaultHint()) }
}
let keyboardFocus = false
window.onpointerdown = () => { keyboardFocus = false }
window.onkeydown = event => {
  if ($("browse").disabled && !$("record").classList.contains("live")) return
  if (event.key === "Tab") keyboardFocus = true
  if (event.target.matches("input") && !capture && (event.key.startsWith("Arrow") || (event.key === " " && keyboardFocus))) return
  if (event.altKey || event.metaKey || event.ctrlKey || document.querySelector("dialog[open]")) return
  const id = { l:"browse", b:"save", r:"listen", y:"self", c:"compare", t:"translation", arrowright:"next", arrowleft:"prev", " ":"record" }[event.key.toLowerCase()]
  if (event.key === "Escape") {
    if (capture) cancelTake()
    else if (!pending) $("clear").click()
  }
  if (event.code === "Space" && playback) { event.preventDefault(); stopPlayback(); return }
  if (!id || (event.code === "Space" && keyboardFocus && event.target.matches("button") && !capture)) return
  event.preventDefault()
  if (!event.repeat) $(id).click()
}
const initial = await library.load()
document.querySelector("main").inert = false
change(initial)
