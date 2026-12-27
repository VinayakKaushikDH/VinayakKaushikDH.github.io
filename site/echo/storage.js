const databaseName = "echo.practice.v1"
const databaseVersion = 1
const takesStore = "takes"
const progressKey = "echo.progress.v1"
let opening

function database() {
  if (!globalThis.indexedDB) return Promise.reject(new Error("IndexedDB unavailable"))
  if (opening) return opening
  opening = new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(takesStore)) {
        request.result.createObjectStore(takesStore, { keyPath:"id" })
      }
    }
    request.onsuccess = () => {
      request.result.onversionchange = () => {
        request.result.close()
        opening = null
      }
      resolve(request.result)
    }
    request.onerror = () => reject(request.error ?? new Error("Couldn’t open local practice storage"))
    request.onblocked = () => reject(new Error("Local practice storage is blocked by another Echo tab"))
  }).catch(error => {
    opening = null
    throw error
  })
  return opening
}

function transact(mode, action) {
  return database().then(db => new Promise((resolve, reject) => {
    const transaction = db.transaction(takesStore, mode)
    let result
    try { result = action(transaction.objectStore(takesStore)) } catch (error) {
      transaction.abort()
      reject(error)
      return
    }
    transaction.oncomplete = () => resolve(result?.result)
    transaction.onerror = () => reject(transaction.error ?? new Error("Local practice storage failed"))
    transaction.onabort = () => reject(transaction.error ?? new Error("Local practice storage was interrupted"))
  }))
}

export const loadSavedTake = id => transact("readonly", store => store.get(id))
export const saveTakeLocally = record => transact("readwrite", store => store.put(record))
export const removeTakeLocally = id => transact("readwrite", store => store.delete(id))

export function readProgress() {
  try { return JSON.parse(localStorage.getItem(progressKey)) ?? {} }
  catch { return {} }
}

export function writeProgress(progress) {
  try {
    localStorage.setItem(progressKey, JSON.stringify(progress))
    return true
  } catch { return false }
}
