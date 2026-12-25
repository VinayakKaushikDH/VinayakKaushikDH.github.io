export const phrases = [
  { id: 38, topic: "Demo", speaker: "Thorsten", ms: 2496, times: [90,330,450,600,1020,1410,2220], de: "Kann ich dir dabei irgendwie weiterhelfen?", en: "Can I help you with that in any way?" },
  { id: 35, topic: "Demo", speaker: "Thorsten", ms: 2531, times: [180,570,630,870,1050,1170,1650,2100], de: "Möchtest du dazu noch ein Beispiel hören?", en: "Would you like to hear another example of that?" },
]

// Approximate activity from 10 ms RMS windows. Never infer phonemes from energy.
export function measure(samples, rate) {
  const size = Math.round(rate / 100)
  const levels = []
  let peak = 0
  for (let i = 0; i < samples.length; i += size) {
    let power = 0
    for (let j = i; j < Math.min(i + size, samples.length); j++) power += samples[j] ** 2
    const level = Math.sqrt(power / size)
    peak = Math.max(peak, level)
    levels.push(level)
  }
  const threshold = Math.max(.006, peak / 25)
  let gap = 0, first = -1, last = -1, quiet = 0, active = 0
  for (let i = 0; i < levels.length; i++) {
    if (levels[i] < threshold) continue
    if (first < 0) first = i
    else if (i - last - 1 > quiet) { quiet = i - last - 1; gap = (last + 1) * .01 }
    active++
    last = i
  }
  if (active < 12) return null
  return { gap, start: first * .01, spanMs: (last - first + 1) * 10, quietMs: quiet >= 18 ? quiet * 10 : 0 }
}

export function evidence(id, mode, reference, take, catalog = phrases) {
  if (!catalog.some(p => p.id === id) || !["Shadow", "Repeat"].includes(mode)) return null
  const valid = m => m && [m.spanMs, m.quietMs].every(n => Number.isInteger(n) && n >= 0 && n <= 13000)
    && m.spanMs >= 120 && m.quietMs <= m.spanMs - 120
  if (!valid(reference) || !valid(take)) return null
  const timing = ({ spanMs, quietMs, ending }) => ({
    spanMs, quietMs, ending: Number.isFinite(ending) && Math.abs(ending) <= 22 ? ending : null,
  })
  return { id, mode, reference: timing(reference), take: timing(take) }
}

// Rebuild the payload on both sides. No transcripts, paths or arbitrary text.
export function report(data, words, cut, catalog = phrases) {
  if (!data) return null
  const phrase = catalog.find(p => p.id === data.id)
  const length = phrase.times.length - 1
  const checked = Array.isArray(words) && words.length === length &&
    words.every(n => n === null || (Number.isInteger(n) && n > 0 && n <= 2600))
  return {...data, cut: cut === true, words: checked ? words : null}
}
