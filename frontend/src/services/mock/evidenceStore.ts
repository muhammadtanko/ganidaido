/**
 * File bytes for the mock backend, kept in IndexedDB (localStorage is too
 * small for photos). Falls back to memory if IndexedDB is unavailable, in
 * which case files are lost on reload.
 */
const DB_NAME = 'gdi-mock-evidence';
const STORE = 'files';
const memory = new Map<string, Blob>();

function open(): Promise<IDBDatabase | null> {
  return new Promise(resolve => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function putBlob(id: string, blob: Blob): Promise<void> {
  memory.set(id, blob);
  const idb = await open();
  if (!idb) return;
  await new Promise<void>(resolve => {
    const tx = idb.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function getBlob(id: string): Promise<Blob | null> {
  if (memory.has(id)) return memory.get(id)!;
  const idb = await open();
  if (!idb) return null;
  return new Promise(resolve => {
    const req = idb.transaction(STORE, 'readonly').objectStore(STORE).get(id);
    req.onsuccess = () => resolve((req.result as Blob) ?? null);
    req.onerror = () => resolve(null);
  });
}

export async function clearBlobs(): Promise<void> {
  memory.clear();
  const idb = await open();
  if (!idb) return;
  await new Promise<void>(resolve => {
    const tx = idb.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}
