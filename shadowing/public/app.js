import { phrases, measure, evidence } from "./practice.js"

const $ = id => document.getElementById(id)
const paths = {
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
const sourceBuffers = new Map()
const takes = new Map()
let index = 0, mode = "Shadow", translated = false, loop = false
let range = null, playback = null, capture = null, pending = false, workletReady
const phrase = () => phrases[index]
const reference = () => sourceBuffers.get(index)
const take = () => takes.get(index)
const upper = () => capture ? reference() : take()?.aligned?.reference ?? reference()
const lower = () => take()?.aligned?.take ?? take()?.buffer
const duration = () => Math.max(upper()?.duration ?? 0, capture ? capture.length / context.sampleRate : lower()?.duration ?? 0, 0.1)

function pad(buffer, seconds) {
  const offset = Math.round(seconds * context.sampleRate)
  if (offset <= 0) return buffer
  const padded = context.createBuffer(1, buffer.length + offset, context.sampleRate)
  padded.copyToChannel(buffer.getChannelData(0), 0, offset)
  return padded
}
$("align").onclick = () => {
  stopPlayback()
  range = null
  const current = take()
  current.aligned = current.aligned ? null : {
    reference: pad(reference(), current.lag),
    take: pad(current.buffer, -current.lag),
  }
  hint(current.aligned ? "Estimated speech starts aligned. Your original timing is preserved." : "Original timing including device delay.")
  update()
}
const seconds = n => n.toFixed(2) + " s"
const hint = message => { $("hint").textContent = message }
const defaultHint = () => mode === "Shadow"
  ? "Use headphones and speak along with the reference. Press Space to stop."
  : "Listen to the whole phrase, then repeat it. Press Space to stop."
const recording = () => capture && context.currentTime >= capture.start

function update() {
  const locked = !!capture || pending
  const ready = !!reference()
  for (const id of ["prev", "next", "shadow", "repeat", "loop", "help"]) $(id).disabled = locked
  $("listen").disabled = $("ref").disabled = !ready || locked
  $("self").disabled = $("compare").disabled = !take() || locked
  $("record").disabled = !ready || pending
  $("record").innerHTML = icon(capture ? "stop" : "mic") + (capture ? "Stop" : "Record") + "<kbd>Space</kbd>"
  for (const [id, label] of [["listen","Listen"],["compare","Compare"]]) {
    const active = playback?.button === id
    $(id).innerHTML = icon(active ? "stop" : $(id).dataset.icon) + (active ? "Stop" : label) + "<kbd>" + (id === "listen" ? "R" : "C") + "</kbd>"
  }
  $("shadow").setAttribute("aria-pressed", mode === "Shadow")
  $("repeat").setAttribute("aria-pressed", mode === "Repeat")
  $("loop").setAttribute("aria-pressed", loop)
  $("number").textContent = String(index + 1).padStart(2, "0")
  $("sentence").textContent = phrase().de
  $("translation").setAttribute("aria-expanded", translated)
  $("translation").querySelector("span").textContent = translated ? phrase().en : "Show translation"
  $("refTime").textContent = ready ? seconds(reference().duration) : "—"
  $("takeTime").textContent = capture ? "…" : take() ? seconds(take().buffer.duration) : "—"
  $("align").hidden = !take()?.data || locked
  $("align").setAttribute("aria-pressed", !!take()?.aligned)
  $("review").hidden = !take() || locked
  $("placeholder").hidden = !!take() || !!capture
  if (take()) {
    const { data, cue, request } = take()
    $("summary").textContent = data ? "Activity span · Reference " + seconds(data.reference.spanMs / 1000)
      + " · You " + seconds(data.take.spanMs / 1000) : "Too little signal. Try recording closer to the mic."
    $("coach").disabled = !data || !!request
    $("cue").hidden = !cue
    $("cue").textContent = cue || ""
  }
  draw()
}

function drawTrack(ctx, samples, rate, y, height, width, color) {
  const stride = duration() * rate / width
  let peak = .04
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
  if (upper()) drawTrack(ctx, upper().getChannelData(0), upper().sampleRate, height / 2, height, width, "#70dcff")
  const samples = capture ? capture.samples.subarray(0, capture.length) : lower()?.getChannelData(0)
  if (samples) drawTrack(ctx, samples, context.sampleRate, height * 1.5, height, width, "#ff947b")
  showRange()
}

function cursor(time) {
  $("cursor").style.left = Math.min(100, 100 * time / duration()) + "%"
  $("clock").textContent = seconds(time)
}
function showRange() {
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
  range = null
  showRange()
}
$("plot").onpointermove = event => {
  if (anchor === null) return
  const t = pointerTime(event)
  range = Math.abs(t - anchor) < .05 ? null : [Math.min(t, anchor), Math.max(t, anchor)]
  showRange()
}
$("plot").onlostpointercapture = () => { anchor = null }
$("clear").onclick = () => { stopPlayback(); range = null; showRange() }
new ResizeObserver(draw).observe($("plot"))

function playBuffer(buffer, when, offset, length) {
  const source = context.createBufferSource()
  source.buffer = buffer
  source.connect(context.destination)
  source.start(when, offset, length)
  return source
}
function stopPlayback() {
  if (!playback) return
  playback.source.stop()
  cancelAnimationFrame(playback.frame)
  playback = null
  hint(defaultHint())
  update()
}
async function play(button) {
  const same = playback?.button === button
  stopPlayback()
  if (same || capture || pending) return
  await context.resume()
  const buffers = button === "compare" ? [upper(), lower()] : [button === "self" ? lower() : upper()]
  const [offset, end] = range ?? [0, duration()]
  if (buffers.some(buffer => buffer.duration <= offset)) {
    hint("Selection starts after the end of a track. Select an earlier section.")
    return
  }
  function start(i) {
    const buffer = buffers[i]
    const when = context.currentTime + (i ? .25 : .02)
    const source = playBuffer(buffer, when, offset, Math.min(end, buffer.duration) - offset)
    const run = playback = { source, button }
    function tick() {
      cursor(offset + Math.max(0, context.currentTime - when))
      run.frame = requestAnimationFrame(tick)
    }
    tick()
    hint((buffer === upper() ? "Reference" : "Your take") + (loop ? " · Looping" : " · Playing"))
    update()
    source.onended = () => {
      if (playback !== run) return
      cancelAnimationFrame(run.frame)
      if (i + 1 < buffers.length) start(i + 1)
      else if (loop) start(0)
      else { playback = null; update(); hint(defaultHint()) }
    }
  }
  start(0)
}
$("ref").onclick = $("listen").onclick = () => play("listen")
$("self").onclick = () => play("self")
$("compare").onclick = () => play("compare")
$("loop").onclick = () => { loop = !loop; update() }

async function record() {
  if (capture) return finish()
  stopPlayback()
  range = null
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
    const node = new AudioWorkletNode(context, "capture")
    const start = context.currentTime + .15
    const ref = reference()
    const session = capture = {
      stream, mic, node, source: playBuffer(ref, start, 0, ref.duration),
      start: start + (mode === "Repeat" ? ref.duration : 0),
      samples: new Float32Array(12 * context.sampleRate), length: 0,
    }
    node.port.onmessage = ({ data: { frame, channel } }) => {
      const offset = frame - Math.round(session.start * context.sampleRate)
      if (offset + channel.length <= 0 || offset >= session.samples.length) return
      const end = Math.min(offset + channel.length, session.samples.length)
      session.samples.set(channel.subarray(Math.max(0, -offset), end - offset), Math.max(0, offset))
      session.length = end
    }
    mic.connect(node).connect(context.destination)
    stream.getAudioTracks()[0].onended = () => { if (capture === session) finish() }
    session.timer = setInterval(() => {
      const time = context.currentTime - session.start
      if (time >= 12) return finish()
      $("takeTime").textContent = recording() ? seconds(time) : "Wait…"
      hint(recording() ? "Recording · Press Space to stop" : "Listen first…")
      cursor(Math.max(0, time < 0 ? context.currentTime - start : time))
      if (recording()) draw()
    }, 60)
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
function finish() {
  const { samples, length } = release()
  if (length < .25 * context.sampleRate) {
    hint("Stopped too soon. Try recording again.")
  } else {
    const buffer = context.createBuffer(1, length, context.sampleRate)
    buffer.copyToChannel(samples.subarray(0, length), 0)
    const original = measure(reference().getChannelData(0), context.sampleRate)
    const recorded = measure(buffer.getChannelData(0), context.sampleRate)
    const data = evidence(phrase().id, mode, original, recorded)
    const lag = data ? recorded.start - original.start : 0
    take()?.request?.abort()
    takes.set(index, { buffer, data, lag })
    hint("Drag across the tracks to compare a section. Device delay is included.")
  }
  update()
}
$("record").onclick = record
document.addEventListener("visibilitychange", () => {
  if (document.hidden && capture) finish()
})
window.addEventListener("pagehide", () => { if (capture) release(); stopPlayback() })
$("discard").onclick = () => {
  stopPlayback()
  take().request?.abort()
  takes.delete(index)
  range = null
  hint(defaultHint())
  update()
}

$("coach").onclick = () => {
  const { mode, reference, take } = takes.get(index).data
  const describe = m => m.spanMs + " ms span, " + m.quietMs + " ms longest gap"
  $("preview").textContent = [phrase().de, mode, "Reference · " + describe(reference), "You · " + describe(take)].join("\n")
  $("consent").returnValue = ""
  $("consent").showModal()
}
$("consent").onclose = async () => {
  if ($("consent").returnValue !== "send") return
  const current = take()
  current.request = new AbortController()
  current.cue = "Codex is comparing the timing…"
  update()
  try {
    const response = await fetch("/coach", {
      method: "POST", signal: current.request.signal, body: JSON.stringify(current.data),
      headers: { "Content-Type": "application/json", "X-Session": document.querySelector('meta[name="session"]').content },
    })
    if (!response.ok) throw new Error()
    current.cue = (await response.json()).cue
  } catch {
    current.cue = "No cue returned. Check that Codex is signed in and try again. You can still compare the tracks."
  } finally {
    current.request = null
    update()
  }
}

async function change(delta) {
  stopPlayback()
  range = null
  translated = false
  index = (index + delta + phrases.length) % phrases.length
  const key = index
  update()
  hint("Loading reference…")
  try {
    if (!reference()) {
      const response = await fetch("/" + phrase().id + ".wav")
      sourceBuffers.set(key, await context.decodeAudioData(await response.arrayBuffer()))
    }
    if (key === index) { update(); hint(defaultHint()) }
  } catch {
    if (key === index) hint("Couldn’t load the recording. Reload to try again.")
  }
}
$("prev").onclick = () => change(-1)
$("next").onclick = () => change(1)
$("translation").onclick = () => { translated = !translated; update() }
$("help").onclick = () => $("guide").showModal()
for (const value of ["Shadow", "Repeat"]) {
  $(value.toLowerCase()).onclick = () => { mode = value; update(); hint(defaultHint()) }
}
let keyboardFocus = false
window.onpointerdown = () => { keyboardFocus = false }
window.onkeydown = event => {
  if (event.key === "Tab") keyboardFocus = true
  if (event.altKey || event.metaKey || event.ctrlKey || document.querySelector("dialog[open]")) return
  const id = { r:"listen", y:"self", c:"compare", t:"translation", arrowright:"next", arrowleft:"prev", " ":"record" }[event.key.toLowerCase()]
  if (event.key === "Escape") {
    if (capture) finish()
    else if (!pending) $("clear").click()
  }
  if (event.code === "Space" && playback) { event.preventDefault(); stopPlayback(); return }
  if (!id || (event.code === "Space" && keyboardFocus && event.target.matches("button") && !capture)) return
  event.preventDefault()
  if (!event.repeat) $(id).click()
}
change(0)
