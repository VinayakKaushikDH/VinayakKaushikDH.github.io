const stores = { a1b1: "grammatik-aktiv-2020", b2c1: "grammatik-ultraaktiv-2019" };
export const empty = () => ({ version: 1, entries: {}, last: "" });

export function validate(data, book) {
  if (
    data?.version !== 1 ||
    !data.entries ||
    typeof data.entries !== "object" ||
    Array.isArray(data.entries) ||
    typeof data.last !== "string" ||
    !/^(?:[1-9]\d?(?:\/(?:\d{1,2}[a-z]?|audio))?)?$/.test(data.last)
  )
    throw Error();
  const ids =
    book &&
    new Set([
      ...book.chapters.flatMap((c) => c.tasks.map((t) => t.id)),
      ...book.partners.map((p) => "p" + p.n),
      ...book.chapters.map((c) => "s" + c.n),
    ]);
  if (book && data.last) {
    const [n, label] = data.last.split("/");
    const ch = book.chapters[n - 1];
    if (!ch || (label && label !== "audio" && !ch.tasks.some((t) => t.label === label))) throw Error();
  }
  for (const [id, e] of Object.entries(data.entries)) {
    if (
      (ids && !ids.has(id)) ||
      typeof e?.done !== "boolean" ||
      !Array.isArray(e.values) ||
      e.values.some((v) => typeof v !== "string")
    )
      throw Error();
  }
  return data;
}

export function readProgress(id, book) {
  const raw = localStorage.getItem(stores[id]);
  return raw ? validate(JSON.parse(raw), book) : empty();
}
export function writeProgress(id, data) {
  localStorage.setItem(stores[id], JSON.stringify(data));
}

const readingKey = "grammatik-lesebuch";
function validateReading(data, guide) {
  if (!Array.isArray(data?.read) || typeof data.last !== "string") throw Error();
  const ids = new Set(data.read);
  if (ids.size !== data.read.length) throw Error();
  if (data.last) ids.add(data.last);
  for (const id of ids) {
    if (
      typeof id !== "string" ||
      !/^[a-z0-9-]+$/.test(id) ||
      (guide && !guide.pages.some((p) => p.slug === id))
    )
      throw Error();
  }
  return data;
}

export function readGuideProgress() {
  const raw = localStorage.getItem(readingKey);
  return raw ? validateReading(JSON.parse(raw)) : { read: [], last: "" };
}

export function saveGuideProgress(data) {
  localStorage.setItem(readingKey, JSON.stringify(data));
}

export function backup(active, state) {
  const books = {};
  for (const id of Object.keys(stores)) books[id] = id === active ? state : readProgress(id);
  return { version: 2, books, reading: readGuideProgress() };
}

export async function importBackup(data, load) {
  const books = data?.version === 1 ? { a1b1: data } : data?.books;
  const ids = data?.version === 1 ? ["a1b1"] : ["a1b1", "b2c1"];
  if (![1, 2].includes(data?.version) || !books) throw Error();
  for (const id of ids) validate(books[id], await load(id));
  const reading = data.version === 2 && Object.hasOwn(data, "reading");
  if (reading) validateReading(data.reading, await load("reading"));
  const message = reading
    ? "Fortschritt in beiden Übungsbüchern und im Lesebuch ersetzen?"
    : ids.length === 2
      ? "Fortschritt in beiden Büchern ersetzen?"
      : "Nur den Fortschritt in Grammatik aktiv (A1–B1) ersetzen?";
  if (!confirm(message)) return;
  // Old backups leave the reading marks untouched. Roll back earlier writes on failure.
  const updates = ids.map((id) => [stores[id], books[id]]);
  if (reading) updates.push([readingKey, data.reading]);
  const before = [];
  try {
    for (const [key, value] of updates) {
      const previous = localStorage.getItem(key);
      localStorage.setItem(key, JSON.stringify(value));
      before.push([key, previous]);
    }
  } catch (error) {
    for (const [key, value] of before.reverse()) {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    }
    throw error;
  }
  return books;
}
