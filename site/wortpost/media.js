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
export async function storePicture(blob) {
  if (blob.size > 20e6) throw Error("Bild zu groß.")
  const bitmap = await createImageBitmap(blob)
  const canvas = document.createElement("canvas")
  const k = Math.min(1, 768 / Math.max(bitmap.width, bitmap.height))
  canvas.width = Math.round(bitmap.width * k)
  canvas.height = Math.round(bitmap.height * k)
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return storeBlob(await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.9)), "webp")
}
