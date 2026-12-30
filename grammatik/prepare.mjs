import { readFile, writeFile } from "node:fs/promises";
import { seal, unlock } from "../site/grammatik/vault.mjs";

const key = await unlock(process.env.BOOK_PASSWORD);
const bytes = await readFile(process.argv[2]);
await writeFile(
  new URL("../site/grammatik/book.bin", import.meta.url),
  new Uint8Array(await (await seal(key, bytes)).arrayBuffer()),
);
