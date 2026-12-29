import { wordOnly, byID, blanks, stripArticle, distinctExample, tokens } from "./catalog.js"
import { soundName } from "./media.js"
import { drawStyle } from "./styles.js"
import { provider, request } from "./provider.js"

// Select only the current word's direction. Each job carries just one style reference.
const cues = {
  weil: "Ein kleines Monster steigt mit dem Helm in der Hand in den Bus. Direkt daneben steht sein Fahrrad mit plattem Reifen.",
  einfach:
    "Ein Monster setzt mühelos zwei große Puzzleteile zusammen. Daneben sitzt ein zweites ratlos vor sehr vielen kleinen Teilen.",
}
export const motifFor = (item, d) => d.scene.trim() || cues[item.key] || d.motif || ""

const fields = ["word", "type", "ipa", "form", "prompt", "answer"]
export const needsText = (d) => fields.some((k) => !d[k].trim()) || !d.de.trim()
const fingerprint = ({ kind, d }) =>
  JSON.stringify(
    kind === "picture"
      ? [d.image, d.scene, d.style]
      : [...fields.map((k) => d[k]), d.de, d.extra, d.audio, d.sound, d.hide],
  )

// The sense and lemma are catalog data. Neither generation path depends on the other's output.
function applyText(job, result) {
  const { item, d, sentenceOnly, fill } = job
  const { lemma, de, motif, ...proposal } = result
  const hide = blanks(item, de)
  const reveals = tokens(proposal.prompt).some((t) => t[0].toLowerCase() === item.key.toLowerCase())
  if (
    lemma !== item.key ||
    stripArticle(proposal.word) !== lemma ||
    !/^([^_]*_{3,}[^_]*)$/u.test(proposal.prompt) ||
    !hide.length ||
    (lemma.length > 2 && reveals) ||
    (item.pos === "n" && proposal.type.match(/Nomen|Substantiv/i) && !/^(der|die|das) /.test(proposal.word))
  )
    throw Error("Wort oder Lücke unpassend. Text erneut erstellen.")
  proposal.answer = proposal.word
  if (proposal.type === "Substantiv") proposal.type = "Nomen"
  if (!sentenceOnly) {
    if (!d.image && !d.motif && motif) d.motif = motif
    for (const k of fields)
      if (!fill || !d[k] || d[k] === item.word || (k === "prompt" && d[k] === "Was ist das? Mit Artikel."))
        d[k] = proposal[k]
  }
  if (soundName(d) && !wordOnly(d)) {
    if (!fill || !d.extra) d.extra = distinctExample(d.de, de)
  } else if (!fill || !d.de) {
    d.de = de
    d.hide = hide
  }
}

export function generator(isCurrent, update) {
  const jobs = new Map()
  const waiting = []
  let running = 0
  function pump() {
    while (running < 5 && waiting.length) {
      const run = waiting.shift()
      running++
      run().finally(() => {
        running--
        pump()
      })
    }
  }
  function valid(job) {
    return jobs.get(job.key) === job && isCurrent(job.id, job.d)
  }
  function stage(job, label, error = "") {
    if (!valid(job)) return
    job.label = label
    job.error = error
    update(job.id)
  }
  function enqueue(id, d, kind, options = {}) {
    const key = id + kind
    if (jobs.get(key)?.label) return
    const item = byID.get(id)
    const job = { id, d, item, kind, key, route: provider(), ...options }
    if (kind === "picture") job.style = d.style || drawStyle(d.imageStyle)
    job.start = fingerprint(job)
    jobs.set(key, job)
    stage(job, "Wartet")
    return job
  }
  async function process(group) {
    const active = group.filter((job) => {
      if (!valid(job)) return false
      if (fingerprint(job) === job.start) return true
      stage(job, "", "Entwurf geändert. Deine Eingaben bleiben erhalten.")
      return false
    })
    if (!active.length) return
    const picture = active[0].kind === "picture"
    const route = active[0].route
    const direct = route.mode === "api"
    try {
      const inputs = active.map(({ item, d, style }) => {
        const meaning = { lemma: item.key, sense: item.gloss.split(", ")[0] }
        return picture
          ? { ...meaning, scene: motifFor(item, d), style }
          : {
              ...meaning,
              motif: motifFor(item, d),
              recording: wordOnly(d) ? "" : d.de,
              previous: d.extra || d.prompt,
            }
      })
      active.forEach((j) =>
        stage(j, picture ? (direct ? "API · Bild" : "Luna · Bild") : direct ? "API · Text" : "Sol · Text"),
      )
      let results
      if (picture) results = [await request("picture", inputs[0], route)]
      else {
        const drafts = await request("text", { cards: inputs }, route)
        if (!active.some(valid)) return
        active.forEach((j) => stage(j, direct ? "API · Prüfung" : "Sol · Prüfung"))
        results = await request(
          "review",
          { cards: inputs.map((input, i) => ({ ...input, ...drafts[i] })) },
          route,
        )
      }
      active.forEach((job, i) => {
        if (!valid(job)) return
        try {
          if (job.start !== fingerprint(job))
            throw Error("Entwurf geändert. Deine Eingaben bleiben erhalten.")
          if (picture) {
            job.d.image = results[i]
            job.d.imageStyle = job.style
          } else applyText(job, results[i])
          stage(job, "")
        } catch (err) {
          stage(job, "", err.message)
        }
      })
    } catch (err) {
      active.forEach((job) => stage(job, "", job.label + " · " + err.message))
    }
  }
  function schedule(jobs, size) {
    const done = []
    for (let i = 0; i < jobs.length; i += size) {
      const group = jobs.slice(i, i + size)
      done.push(new Promise((resolve) => waiting.push(() => process(group).finally(resolve))))
    }
    pump()
    return Promise.all(done)
  }
  return {
    get: (id, kind) => jobs.get(id + kind),
    cancel(id) {
      for (const kind of ["text", "picture"]) jobs.delete(id + kind)
    },
    reset() {
      jobs.clear()
    },
    run(id, d, kind, sentenceOnly = false) {
      const job = enqueue(id, d, kind, { sentenceOnly })
      if (job) schedule([job], 1)
    },
    batch(ids, drafts) {
      // A slow review should only delay the illustrations in its own group.
      const groups = []
      for (let start = 0; start < ids.length; start += 8)
        groups.push(prepareGroup(ids.slice(start, start + 8), drafts))
      return Promise.all(groups)
    },
  }
  async function prepareGroup(ids, drafts) {
    const text = [],
      art = []
    for (const id of ids) {
      const d = drafts[id]
      if (needsText(d)) text.push(enqueue(id, d, "text", { fill: true }))
      if (!d.image) art.push(enqueue(id, d, "picture"))
    }
    await schedule(text.filter(Boolean), 8)
    await schedule(art.filter(Boolean), 1)
  }
}
