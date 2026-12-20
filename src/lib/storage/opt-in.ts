/**
 * Keeping a tool's data between visits, only when the person asks.
 *
 * The data lives in IndexedDB. Whether to open it at all is decided by one
 * flag in localStorage, so a visitor who never opted in gets no database
 * created just by loading the page. Turning the option off deletes the
 * database, not just the flag.
 */
export interface OptInStore<T> {
  isRemembering(): boolean;
  load(): Promise<T | null>;
  save(value: T): Promise<void>;
  start(value: T): Promise<void>;
  stop(): Promise<void>;
}

export function optInStore<T>(db: string, flag: string, validate: (value: unknown) => value is T): OptInStore<T> {
  const STORE = 'data';
  const KEY = 'value';
  const isRemembering = () => { try { return localStorage.getItem(flag) === '1'; } catch { return false; } };

  const open = () => new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(db, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  async function run<R>(mode: IDBTransactionMode, body: (store: IDBObjectStore) => IDBRequest<R>): Promise<R> {
    const handle = await open();
    try {
      return await new Promise<R>((resolve, reject) => {
        const tx = handle.transaction(STORE, mode);
        const request = body(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(request.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      handle.close();
    }
  }

  const save = async (value: T) => { if (isRemembering()) await run('readwrite', (s) => s.put(value, KEY)); };
  return {
    isRemembering,
    async load() {
      if (!isRemembering()) return null;
      const stored = await run<unknown>('readonly', (s) => s.get(KEY));
      return validate(stored) ? stored : null;
    },
    save,
    async start(value) { localStorage.setItem(flag, '1'); await save(value); },
    async stop() {
      try { localStorage.removeItem(flag); } catch { /* storage blocked: nothing was kept either */ }
      await new Promise<void>((resolve) => {
        const request = indexedDB.deleteDatabase(db);
        request.onsuccess = () => resolve();
        request.onerror = () => resolve();
        request.onblocked = () => resolve();
      });
    },
  };
}
