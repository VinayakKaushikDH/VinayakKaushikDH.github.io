import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { seal, unlock, unseal } from "../site/grammatik/vault.mjs";

// Archive and playback use different keys. Only the playback key reaches a reader.
const [mode, archive, output] = process.argv.slice(2);
if (!["pack", "restore"].includes(mode) || !archive) {
  throw Error("Usage: node grammatik/audio.mjs pack|restore ARCHIVE [AUDIO_DIR]");
}
const dir = output || fileURLToPath(new URL("../site/grammatik/audio/", import.meta.url));
const book = await unlock(process.env.BOOK_PASSWORD);
const master = Buffer.from(process.env.GRAMMATIK_ARCHIVE_KEY || "", "base64");
if (master.length !== 32) throw Error("Expected a 32-byte GRAMMATIK_ARCHIVE_KEY");
const archiveKey = await crypto.subtle.importKey("raw", master, "AES-GCM", false, ["encrypt", "decrypt"]);
const pack = mode === "pack";
const scratch = await mkdtemp(join(tmpdir(), "grammatik-"));
const names = Array.from({ length: 84 }, (_, i) => i + 2 + ".bin");
try {
  if (!pack) {
    execFileSync("tar", ["-xf", archive, "-C", scratch, ...names]);
    await mkdir(dir, { recursive: true });
  }
  for (const name of names) {
    const source = await readFile(join(pack ? dir : scratch, name));
    const data = await unseal(pack ? book : archiveKey, new Blob([source]));
    const encrypted = await seal(pack ? archiveKey : book, data);
    await writeFile(join(pack ? scratch : dir, name), new Uint8Array(await encrypted.arrayBuffer()));
  }
  if (pack)
    execFileSync("tar", ["-cf", archive, "-C", scratch, ...names], {
      env: { ...process.env, COPYFILE_DISABLE: "1" },
    });
  console.log(mode, names.length, "chapter recordings (002–085)");
} finally {
  await rm(scratch, { recursive: true, force: true });
}
