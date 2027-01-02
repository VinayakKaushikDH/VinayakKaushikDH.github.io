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

export function backup(active, state) {
  const books = {};
  for (const id of Object.keys(stores)) books[id] = id === active ? state : readProgress(id);
  return { version: 2, books };
}

export async function importBackup(data, load) {
  const books = data?.version === 1 ? { a1b1: data } : data?.books;
  const ids = data?.version === 1 ? ["a1b1"] : ["a1b1", "b2c1"];
  if (![1, 2].includes(data?.version) || !books) throw Error();
  for (const id of ids) validate(books[id], await load(id));
  const message =
    ids.length === 2
      ? "Fortschritt in beiden Büchern ersetzen?"
      : "Nur den Fortschritt in Grammatik aktiv (A1–B1) ersetzen?";
  if (!confirm(message)) return;
  // Validate both halves before changing either. Roll back on a quota error.
  const before = localStorage.getItem(stores.a1b1);
  writeProgress("a1b1", books.a1b1);
  if (ids.length === 2) {
    try {
      writeProgress("b2c1", books.b2c1);
    } catch (error) {
      if (before === null) localStorage.removeItem(stores.a1b1);
      else localStorage.setItem(stores.a1b1, before);
      throw error;
    }
  }
  return books;
}
