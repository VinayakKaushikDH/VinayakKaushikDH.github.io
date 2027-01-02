import { unzipSync } from "../wortpost/export-libs.mjs";
import { unseal } from "./vault.mjs";

export async function readUltra(key) {
  async function load(path) {
    const response = await fetch("ultra/" + path + ".bin");
    if (!response.ok) throw Error("Grammatik ultraaktiv konnte nicht geladen werden.");
    return unseal(key, await response.blob());
  }
  const bytes = await load("lessons");
  const files = unzipSync(new Uint8Array(bytes));
  const book = JSON.parse(new TextDecoder().decode(files["lessons.json"]));
  const pictures = new Map();
  book.illustrate = async (img, name) => {
    if (!/^\d+\.jpg$/.test(name)) return;
    if (!pictures.has(name))
      pictures.set(
        name,
        load("images/" + name).then((data) => URL.createObjectURL(new Blob([data], { type: "image/jpeg" }))),
      );
    try {
      img.src = await pictures.get(name);
    } catch {
      pictures.delete(name);
      img.alt = "Abbildung nicht verfügbar. Bitte erneut öffnen.";
    }
  };
  return book;
}

// Only the requested exercise needs a DOM. Keep its printed key intact for review.
export function fragment(xml) {
  const page = new DOMParser().parseFromString("<section>" + xml + "</section>", "application/xml");
  if (page.querySelector("parsererror")) throw Error("Lesefehler");
  return [...page.documentElement.children];
}
