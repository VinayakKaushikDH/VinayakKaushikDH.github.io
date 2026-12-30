import { mkdir, writeFile, stat } from "node:fs/promises";
import { setTimeout as pause } from "node:timers/promises";
import { unlock, seal } from "../site/grammatik/vault.mjs";

const base =
  "https://raw.githubusercontent.com/SpringNuance/Deutsch-Goethe-Zertifikat-Materials/main/Grammatik%20Aktiv/A1-B1%20Grammatik%20Aktiv";
const key = await unlock(process.env.BOOK_PASSWORD);
const dir = new URL("../site/grammatik/audio/", import.meta.url);
await mkdir(dir, { recursive: true });
// Track 001 introduces the book. Only package chapter recordings.
let next = 2;
async function worker() {
  while (next <= 85) {
    const n = next++;
    const path = new URL(n + ".bin", dir);
    if ((await stat(path).catch(() => null))?.size > 10000) continue;
    const url = base + "/AUDIO_" + Math.min(3, Math.ceil(n / 25)) + "/" + String(n).padStart(3, "0") + ".mp3";
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(90000) });
        if (!res.ok) throw Error(res.status);
        const data = new Uint8Array(await res.arrayBuffer());
        if (data.length < 10000 || !(data[0] === 255 || new TextDecoder().decode(data.slice(0, 3)) === "ID3"))
          throw Error("Not an MP3");
        const blob = await seal(key, data);
        await writeFile(path, new Uint8Array(await blob.arrayBuffer()));
        console.log(n, data.length);
        break;
      } catch (e) {
        console.error(n, e.message, e.cause?.message);
        if (attempt === 2) process.exitCode = 1;
        else await pause(1200 * (attempt + 1));
      }
    }
  }
}
await Promise.all([worker(), worker(), worker()]);
