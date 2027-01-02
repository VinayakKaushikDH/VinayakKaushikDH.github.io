import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { zipSync, unzipSync } from "../site/wortpost/export-libs.mjs";
import { seal, unseal, unlock } from "../site/grammatik/vault.mjs";

const [edition, archive, dir] = process.argv.slice(2);
if (!["aktiv", "ultra"].includes(edition) || !archive || !dir)
  throw Error("Usage: node grammatik/restore.mjs aktiv|ultra ARCHIVE DIR");

const ultra = edition === "ultra";
const variable = ultra ? "ULTRA_ARCHIVE_KEY" : "GRAMMATIK_ARCHIVE_KEY";
const secret = Buffer.from(process.env[variable] || "", "base64");
if (secret.length !== 32) throw Error("Expected a 32-byte " + variable);
const master = await crypto.subtle.importKey("raw", secret, "AES-GCM", false, ["decrypt"]);
const key = await unlock(process.env.BOOK_PASSWORD);
async function open(path) {
  return new Uint8Array(await unseal(master, new Blob([await readFile(path)])));
}
async function publish(path, bytes) {
  if (!bytes?.length) throw Error("Missing " + path);
  const blob = await seal(key, bytes);
  await writeFile(join(dir, path + ".bin"), new Uint8Array(await blob.arrayBuffer()));
}

const files = unzipSync(await open(archive));
const lessons = ultra ? unzipSync(files["lessons.zip"]) : files;
const book = JSON.parse(new TextDecoder().decode(lessons["lessons.json"]));
const tasks = book.chapters.flatMap((c) => c.tasks);
const [chapters, exercises, partners, extras, images] = ultra
  ? [88, 499, 9, 16, 400]
  : [80, 506, 11, 11, 578];
const tracks = new Set(book.chapters.flatMap((c) => c.tracks));
const names = Object.keys(lessons).filter((name) => /^\d+\.jpg$/.test(name));
if (
  (ultra && Object.keys(files).length !== 37) ||
  book.chapters.length !== chapters ||
  book.chapters.some((c) => !c.heading || !c.theory || !c.tasks.length) ||
  tasks.length !== exercises ||
  new Set(tasks.map((task) => task.id)).size !== exercises ||
  tasks.some((task) => !task.id || (!task.prompt && !task.body)) ||
  book.partners.length !== partners ||
  book.extras.length !== extras ||
  names.length !== images ||
  Object.keys(lessons).length !== images + 1 ||
  tracks.size !== (ultra ? 36 : 84) ||
  Array.from({ length: tracks.size }, (_, i) => i + 2).some((n) => !tracks.has(n))
)
  throw Error("Incomplete " + edition + " archive");

const referenced = new Set();
JSON.stringify(book, (field, value) => {
  if (typeof value === "string")
    for (const [, name] of value.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)) referenced.add(name);
  if (field === "keyImage") referenced.add(value + ".jpg");
  return value;
});
if (referenced.size !== names.length || names.some((name) => !referenced.has(name)))
  throw Error("Illustrations do not match the lesson references");

if (ultra) {
  // The printed answers for tables 6.1 and 7.1 only show a picture.
  const tables = JSON.parse(new TextDecoder().decode(await open(new URL("./tables.bin", import.meta.url))));
  for (const task of tasks) if (tables[task.id]) task.table = tables[task.id];
  await mkdir(join(dir, "audio"), { recursive: true });
  for (const n of tracks) await publish("audio/" + n, files[n + ".mp3"]);
}

await mkdir(join(dir, "images"), { recursive: true });
for (const name of names) await publish("images/" + name, lessons[name]);
await publish("lessons", zipSync({ "lessons.json": new TextEncoder().encode(JSON.stringify(book)) }));
console.log(edition, chapters, "chapters,", exercises, "exercises,", images, "images,", extras, "appendices");
