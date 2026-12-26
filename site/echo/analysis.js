// Display gain is independent of playback gain. Normalize speech using its louder
// 10 ms frames, keeping headroom for transients and leaving silent input alone.
export function voiceGain(samples, rate) {
  const size = Math.round(rate / 100)
  const levels = []
  let peak = 0
  for (let i = 0; i < samples.length; i += size) {
    let power = 0
    for (let j = i; j < Math.min(samples.length, i + size); j++) {
      peak = Math.max(peak, Math.abs(samples[j]))
      power += samples[j] ** 2
    }
    levels.push(Math.sqrt(power / size))
  }
  levels.sort((a,b) => b - a)
  const loud = levels[Math.floor(levels.length * .10)]
  return loud < .001 ? 1 : Math.min(40, .9 / peak, .135 / loud)
}

export function resample(samples, rate, target) {
  const stride = rate / target
  const result = new Float32Array(Math.floor(samples.length / stride))
  for (let i = 0; i < result.length; i++) {
    const start = Math.round(i * stride)
    const end = Math.round((i + 1) * stride)
    for (let j = start; j < end; j++) result[i] += samples[j] / (end - start)
  }
  return result
}

function median(values) {
  const sorted = [...values].sort((a,b) => a - b)
  return sorted[Math.floor(values.length / 2)]
}

// Four short frequency sweeps make a distinct timing marker even when
// the speaker and microphone change its level or invert its polarity.
const markers = [.18, .83, 1.48, 2.13]
const sweepSeconds = .024
export function delayProbe(rate) {
  const samples = new Float32Array(Math.round(2.75 * rate))
  for (const time of markers) {
    const start = Math.round(time * rate)
    for (let i = 0; i < sweepSeconds * rate; i++) {
      const t = i / rate
      const phase = 2 * Math.PI * (500 * t + 1300 * t * t / sweepSeconds)
      samples[start+i] = .36 * Math.sin(phase) * Math.sin(Math.PI * t / sweepSeconds) ** 2
    }
  }
  return samples
}

function findSweep(samples, marker, start, end) {
  let best = .42, position = -1
  const energy = marker.reduce((sum,v) => sum + v*v, 0)
  for (let i = start; i <= end; i++) {
    let dot = 0, power = 0
    for (let j = 0; j < marker.length; j++) {
      const v = samples[i+j]
      dot += marker[j] * v
      power += v * v
    }
    if (power < marker.length * 1e-8) continue
    const score = Math.abs(dot) / Math.sqrt(energy * power)
    if (score > best) { best = score; position = i }
  }
  return position
}

export function measureDelay(samples, rate) {
  const probe = delayProbe(rate)
  if (samples.length !== probe.length) return null
  const coarse = resample(samples, rate, 8000)
  const template = resample(probe, rate, 8000)
  const offsets = []
  for (const time of markers) {
    const first = Math.round(time * 8000)
    const marker = template.subarray(first, first + sweepSeconds * 8000)
    const found = findSweep(coarse, marker, first, first + 4400)
    if (found < 0) return null
    const start = Math.round(time * rate)
    const center = Math.round(found * rate / 8000)
    const radius = Math.ceil(rate * .001)
    const fine = probe.subarray(start, start + Math.round(sweepSeconds * rate))
    const exact = findSweep(samples, fine, Math.max(start, center-radius), center+radius)
    if (exact < 0) return null
    offsets.push(exact - start)
  }
  // Estimate from three returns and verify against a fourth independent return.
  const frames = median(offsets.slice(0,3))
  const residual = Math.max(...offsets.map(n => Math.abs(n-frames)))
  return residual <= rate * .008 ? { frames, residual } : null
}

// YIN-style cumulative normalized difference. Leave gaps for unvoiced frames.
function frequency(x, start) {
  let total = 0, best = 1, period = 0
  for (let lag = 1; lag <= 120; lag++) {
    let difference = 0
    for (let i = start; i < start + 200; i++) difference += (x[i] - x[i + lag]) ** 2
    total += difference
    const d = total ? difference * lag / total : 1
    if (lag < 19) continue
    if (d < best) { best = d; period = lag }
    else if (best < .18) break
  }
  return best < .24 ? 8000 / period : null
}

export function melody(samples, rate) {
  const x = resample(samples, rate, 8000)
  const raw = [null, null]
  for (let i = 0; i + 320 <= x.length; i += 80) {
    let power = 0
    for (let j = i; j < i + 320; j++) power += x[j] ** 2
    raw.push(power / 320 > .00004 ? frequency(x, i) : null)
  }
  const base = median(raw.filter(Boolean))
  const points = raw.map((f,i) => {
    if (!f) return null
    const near = raw.slice(i-2, i+3).filter(n => n && Math.abs(Math.log2(n/f)) < .24)
    if (near.length < 3) return null
    const st = 12 * Math.log2(median(near) / base)
    return Math.abs(st) <= 11 ? st : null
  })
  const voiced = points.filter(p => p !== null)
  if (voiced.length < 16) return { points: [], ending: null }
  // Ignore isolated voiced fragments after a gap or octave jump.
  let tail = []
  for (let i = points.length - 1; i >= 0 && tail.length < 24; i--) {
    const v = points[i]
    if (v === null || (tail.length && Math.abs(tail[0] - v) > 5)) {
      if (tail.length >= 13) break
      tail = []
    }
    if (v !== null) tail.unshift(v)
  }
  if (tail.length < 13) return { points, ending: null }
  const ending = median(tail.slice(-6)) - median(tail.slice(0,6))
  return { points, ending: Math.round(ending * 10) / 10 }
}

// Strict ordered matches only. A transcript difference is never a sound judgment.
export function wordMatches(phrase, result) {
  const expected = phrase.de.replace(/[.,!?]/g, "").toLowerCase().split(" ")
  let next = 0
  return expected.map(word => {
    const i = result.findIndex((w,j) => j >= next && w.word === word && w.conf >= .65)
    if (i < 0) return null
    next = i + 1
    return result[i]
  })
}

export function focusFor(phrase, take) {
  const { comparison, matches } = take
  if (!comparison) return null
  const { reference: a, take: b } = comparison
  const last = phrase.times.length - 2
  if (take.cut) return { word: last, text: "The ending may be cut off. Check the timing." }
  const differences = (matches ?? []).map((w,i) => {
    if (!w) return null
    const target = phrase.times[i+1] - phrase.times[i]
    const actual = Math.round(1000 * (w.end - w.start))
    return { word: i, target, actual, delta: Math.abs(target - actual) }
  }).filter(Boolean).sort((a,b) => b.delta - a.delta)
  const biggest = differences[0]
  if (biggest?.delta >= 110) {
    const {word, target, actual} = biggest
    return {word, text: "Aim for " + target + " ms. Your estimate is " + actual + " ms."}
  }
  if (b.ending != null && a.ending != null && Math.abs(b.ending - a.ending) >= 2) {
    const direction = n => n > 1 ? "rises" : n < -1 ? "falls" : "stays level"
    return {word: last, text: "The guide " + direction(a.ending) + ". Your pitch " + direction(b.ending) + "."}
  }
  if (b.quietMs > a.quietMs + 100) {
    return {range: [Math.max(0, b.gap - .18), b.gap + b.quietMs / 1000 + .18], text: "Try connecting the sounds across this " + b.quietMs + " ms pause."}
  }
  return {word: last, text: phrase.id === 38 ? "Stress WEI and keep the ending light." : phrase.id === 35 ? "Hold an e sound and round your lips for ö." : "Match the stress on the last word."}
}

// Make the guide consistent across speakers, keeping comparison and analysis
// on the same mono signal. Leave the original MP3 and frame count intact.
export function prepareGuide(context, decoded) {
  const { numberOfChannels, length, sampleRate } = decoded
  const buffer = context.createBuffer(1, length, sampleRate)
  const samples = buffer.getChannelData(0)
  for (let c = 0; c < numberOfChannels; c++) {
    const channel = decoded.getChannelData(c)
    for (let i = 0; i < length; i++) samples[i] += channel[i] / numberOfChannels
  }
  const gain = .78 * voiceGain(samples, sampleRate)
  for (let i = 0; i < length; i++) samples[i] *= gain
  return buffer
}
