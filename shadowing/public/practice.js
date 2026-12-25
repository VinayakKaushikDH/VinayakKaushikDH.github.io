export const phrases = [
  { id: 38, de: "Kann ich dir dabei irgendwie weiterhelfen?", en: "Can I help you with that in any way?" },
  { id: 35, de: "Möchtest du dazu noch ein Beispiel hören?", en: "Would you like to hear another example of that?" },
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
  let first = -1, last = -1, quiet = 0, active = 0
  for (let i = 0; i < levels.length; i++) {
    if (levels[i] < threshold) continue
    if (first < 0) first = i
    else quiet = Math.max(quiet, i - last - 1)
    active++
    last = i
  }
  if (active < 12) return null
  return { start: first * .01, spanMs: (last - first + 1) * 10, quietMs: quiet >= 18 ? quiet * 10 : 0 }
}

export function evidence(id, mode, reference, take) {
  if (!phrases.some(p => p.id === id) || !["Shadow", "Repeat"].includes(mode)) return null
  const valid = m => m && [m.spanMs, m.quietMs].every(n => Number.isInteger(n) && n >= 0 && n <= 13000)
    && m.spanMs >= 120 && m.quietMs <= m.spanMs - 120
  if (!valid(reference) || !valid(take)) return null
  const timing = ({ spanMs, quietMs }) => ({ spanMs, quietMs })
  return { id, mode, reference: timing(reference), take: timing(take) }
}
