const utf8 = new TextEncoder();
const verifier = "W5Up+zWVTbDO1w66ERwAVIuRuoNH629tRspc/6QyMlk=";
const salt = utf8.encode("Grammatik aktiv A1-B1 · 2020 · v1");

export async function unlock(password) {
  const material = await crypto.subtle.importKey("raw", utf8.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 600000,
      hash: "SHA-256",
    },
    material,
    256,
  );
  const proof = await crypto.subtle.digest("SHA-256", bits);
  if (btoa(String.fromCharCode(...new Uint8Array(proof))) !== verifier)
    throw Error("Falsches Passwort. Bitte noch einmal versuchen.");
  return crypto.subtle.importKey("raw", bits, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function seal(key, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const result = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data);
  return new Blob([iv, result]);
}

export async function unseal(key, blob) {
  const iv = await blob.slice(0, 12).arrayBuffer();
  return crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, await blob.slice(12).arrayBuffer());
}

// IndexedDB can persist the non-extractable CryptoKey without serializing the
// password. Tie it to the verifier so rotating the password invalidates it.
export function rememberKey(key) {
  const slot = "key:" + verifier;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("de.grammatik.aktiv", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("books");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction("books", "readwrite");
      const store = tx.objectStore("books");
      // Discard any imported book on startup, even when opening ultraaktiv first.
      store.delete("a1b1");
      const op = key ? store.put(key, slot) : store.get(slot);
      tx.oncomplete = () => {
        db.close();
        resolve(op.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
