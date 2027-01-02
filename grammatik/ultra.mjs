import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { zipSync, unzipSync } from "../site/wortpost/export-libs.mjs";
import { seal, unseal, unlock } from "../site/grammatik/vault.mjs";

const [mode, archive, dir] = process.argv.slice(2);
if (!["pack", "restore", "sources"].includes(mode) || !archive || !dir)
  throw Error("Usage: node grammatik/ultra.mjs pack|restore|sources ARCHIVE DIR");

const secret = Buffer.from(process.env.ULTRA_ARCHIVE_KEY || "", "base64");
if (secret.length !== 32) throw Error("Expected a 32-byte ULTRA_ARCHIVE_KEY");
const master = await crypto.subtle.importKey("raw", secret, "AES-GCM", false, ["encrypt", "decrypt"]);
async function encrypt(path, key, bytes) {
  const blob = await seal(key, bytes);
  await writeFile(path, new Uint8Array(await blob.arrayBuffer()));
}

const tracks = Array.from({ length: 36 }, (_, i) => i + 2 + ".mp3");
if (mode === "pack") {
  const files = { "lessons.zip": await readFile(join(dir, "lessons.zip")) };
  for (const track of tracks) files[track] = await readFile(join(dir, track));
  await encrypt(archive, master, zipSync(files, { level: 0 }));
} else {
  const bytes = await unseal(master, new Blob([await readFile(archive)]));
  const files = unzipSync(new Uint8Array(bytes));
  const lessons = unzipSync(files["lessons.zip"]);
  if (mode === "sources") {
    // A rebuild needs the transcribed controls from the image-only exercises.
    // Keep these inside the private archive alongside the spoken tracks.
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const { chapters } = JSON.parse(new TextDecoder().decode(lessons["lessons.json"]));
    const controls = Object.fromEntries(
      chapters
        .flatMap((c) => c.tasks)
        .filter((t) => t.controls && !t.solution.includes('class="table1a"'))
        .map((t) => [t.id, t.controls]),
    );
    await writeFile(join(dir, "controls.json"), JSON.stringify(controls, null, 2), {
      flag: "wx",
      mode: 0o600,
    });
    for (const track of tracks) await writeFile(join(dir, track), files[track], { flag: "wx", mode: 0o600 });
  } else {
    const key = await unlock(process.env.BOOK_PASSWORD);
    await mkdir(join(dir, "audio"), { recursive: true });
    await mkdir(join(dir, "images"), { recursive: true });
    // Two tables have only a picture as their key. Attach the separately
    // sealed column indices when rebuilding an existing release.
    const extra = await readFile(new URL("./tables.bin", import.meta.url));
    const tables = JSON.parse(new TextDecoder().decode(await unseal(master, new Blob([extra]))));
    const data = JSON.parse(new TextDecoder().decode(lessons["lessons.json"]));
    for (const task of data.chapters.flatMap((c) => c.tasks)) {
      if (tables[task.id]) task.table = tables[task.id];
    }
    lessons["lessons.json"] = new TextEncoder().encode(JSON.stringify(data));
    // Keep the index small. Each diagram and recording loads on demand.
    await encrypt(join(dir, "lessons.bin"), key, zipSync({ "lessons.json": lessons["lessons.json"] }));
    for (const [name, data] of Object.entries(lessons)) {
      if (/^\d+\.jpg$/.test(name)) await encrypt(join(dir, "images", name + ".bin"), key, data);
    }
    for (const track of tracks)
      await encrypt(join(dir, "audio", track.replace(".mp3", ".bin")), key, files[track]);
  }
}
