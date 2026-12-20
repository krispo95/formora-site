import type { Entry } from './entries';

/**
 * Keeping the tracker's history between visits, only when the person asks.
 *
 * The history lives in IndexedDB. Whether to open it at all is decided by
 * one flag in localStorage, so a visitor who never opted in gets no
 * database created just by loading the page. Turning the option off
 * deletes the database, not just the flag.
 */

const DB = 'formora-tracker';
const STORE = 'history';
const KEY = 'entries';
export const REMEMBER_FLAG = 'formora.tracker.remember';

export function isRemembering(): boolean {
  try { return localStorage.getItem(REMEMBER_FLAG) === '1'; } catch { return false; }
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, body: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = body(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function loadEntries(): Promise<Entry[]> {
  if (!isRemembering()) return [];
  const stored = await run<unknown>('readonly', (s) => s.get(KEY));
  return Array.isArray(stored) ? (stored as Entry[]) : [];
}

export async function saveEntries(entries: readonly Entry[]): Promise<void> {
  if (!isRemembering()) return;
  await run('readwrite', (s) => s.put(entries, KEY));
}

export async function startRemembering(entries: readonly Entry[]): Promise<void> {
  localStorage.setItem(REMEMBER_FLAG, '1');
  await saveEntries(entries);
}

export async function stopRemembering(): Promise<void> {
  try { localStorage.removeItem(REMEMBER_FLAG); } catch { /* storage blocked: nothing was kept either */ }
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(DB);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}
