// Large user media live in IndexedDB. Persist only portable filenames in localStorage.
let database
const urls = new Map()
function readWrite(mode, fn) {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("wortpost-media", 1)
    request.onupgradeneeded = () => request.result.createObjectStore("files")
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  return database.then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("files", mode)
        const request = fn(tx.objectStore("files"))
        tx.oncomplete = () => resolve(request.result)
        tx.onabort = () => reject(tx.error)
      }),
  )
}
export const isLocal = (name) => /^wp-[\da-f-]{36}\.(webp|mp3|wav|ogg|m4a)$/.test(name)
export const soundName = (d) => d.sound || (d.audio ? "../echo/audio/" + d.audio + ".mp3" : "")
export async function storeBlob(blob, ext) {
  const key = "wp-" + crypto.randomUUID() + "." + ext
  await readWrite("readwrite", (store) => store.add(blob, key))
  return key
}
export async function file(key) {
  if (isLocal(key)) {
    const blob = await readWrite("readonly", (store) => store.get(key))
    if (!blob) throw Error("Lokale Datei fehlt.")
    return blob
  }
  const res = await fetch(key)
  if (!res.ok) throw Error("Datei fehlt.")
  return res.blob()
}
export async function url(key) {
  if (!isLocal(key)) return key
  if (!urls.has(key)) urls.set(key, URL.createObjectURL(await file(key)))
  return urls.get(key)
}
// Two pixels per CSS pixel at the largest study size. Keep grain without syncing a full print.
export const pictureBudget = 48 * 1024
export async function compactPicture(blob) {
  if (blob.size > 20e6) throw Error("Bild zu groß.")
  const bitmap = await createImageBitmap(blob)
  try {
    // Keep an already compact WebP intact, including a small direct API render.
    if (
      blob.type === "image/webp" &&
      blob.size <= pictureBudget &&
      Math.max(bitmap.width, bitmap.height) <= 816
    )
      return blob
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    for (const [size, quality] of [
      [488, 0.78],
      [448, 0.72],
      [384, 0.67],
      [320, 0.6],
      [256, 0.5],
    ]) {
      const k = Math.min(1, size / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * k))
      canvas.height = Math.max(1, Math.round(bitmap.height * k))
      ctx.imageSmoothingQuality = "high"
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const result = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality))
      if (result?.type !== "image/webp") throw Error("WebP-Export benötigt einen kompatiblen Browser.")
      if (result.size <= pictureBudget) return result
    }
    throw Error("Bild kann nicht verkleinert werden.")
  } finally {
    bitmap.close()
  }
}
export async function storePicture(blob) {
  return storeBlob(await compactPicture(blob), "webp")
}
