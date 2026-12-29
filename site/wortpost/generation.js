import { byID, blanks, stripArticle, distinctExample, tokens } from "./catalog.js"
import { soundName, storePicture } from "./media.js"

async function request(kind, body) {
  const res = await fetch("./api/" + kind, {
    method: "POST",
    headers: { "X-Wortpost": "1", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {
    throw Error("Verbindung unterbrochen. Lokalen Server prüfen.")
  })
  if (!res.ok)
    throw Error(
      res.status === 429
        ? "Server ausgelastet. Erneut versuchen."
        : (await res.json().catch(() => ({}))).error || "Lokalen Wortpost-Server starten.",
    )
  return kind === "picture" ? storePicture(await res.blob()) : res.json()
}

const fields = ["word", "type", "ipa", "form", "prompt", "answer"]
export const needsText = (d) => fields.some((k) => !d[k].trim()) || !d.de.trim()
const fingerprint = ({ kind, d }) =>
  JSON.stringify(
    kind === "picture"
      ? [d.image, d.scene]
      : [...fields.map((k) => d[k]), d.de, d.extra, d.audio, d.sound, d.hide],
  )

// The sense and lemma are catalog data. Neither generation path depends on the other's output.
function applyText(job, result) {
  const { item, d, sentenceOnly, fill } = job
  const { lemma, de, ...proposal } = result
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
    for (const k of fields)
      if (!fill || !d[k] || d[k] === item.word || (k === "prompt" && d[k] === "Was ist das? Mit Artikel."))
        d[k] = proposal[k]
  }
  if (soundName(d)) {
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
    const job = { id, d, item, kind, key, ...options }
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
    try {
      const inputs = active.map(({ item, d }) => {
        const meaning = { lemma: item.key, sense: item.gloss.split(", ")[0] }
        return picture
          ? { ...meaning, scene: d.scene }
          : { ...meaning, recording: d.de, previous: d.extra || d.prompt }
      })
      active.forEach((j) => stage(j, picture ? "Luna · Bild" : "Sol · Text"))
      let results
      if (picture) results = [await request("picture", inputs[0])]
      else {
        const drafts = await request("text", { cards: inputs })
        if (!active.some(valid)) return
        active.forEach((j) => stage(j, "Sol · Prüfung"))
        results = await request("review", { cards: inputs.map((input, i) => ({ ...input, ...drafts[i] })) })
      }
      active.forEach((job, i) => {
        if (!valid(job)) return
        try {
          if (job.start !== fingerprint(job))
            throw Error("Entwurf geändert. Deine Eingaben bleiben erhalten.")
          if (picture) job.d.image = results[i]
          else applyText(job, results[i])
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
    async batch(ids, drafts) {
      const text = [],
        art = []
      for (const id of ids) {
        const d = drafts[id]
        if (needsText(d)) text.push(enqueue(id, d, "text", { fill: true }))
        if (!d.image) art.push(enqueue(id, d, "picture"))
      }
      await schedule(text.filter(Boolean), 8)
      await schedule(art.filter(Boolean), 1)
    },
  }
}
