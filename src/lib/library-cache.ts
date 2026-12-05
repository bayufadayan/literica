import type { Library } from './types';

const DB_NAME = 'literica-library';
const STORE = 'snapshots';
const KEY = 'library';
let writeQueue: Promise<void> = Promise.resolve();

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE); };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Penyimpanan lokal sedang digunakan tab lain.'));
    request.onsuccess = () => { const db = request.result; db.onversionchange = () => db.close(); resolve(db); };
  });
}

export function isLibrary(value: unknown): value is Library {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return ['books', 'sessions', 'categories', 'memberships'].every(key => Array.isArray(item[key]));
}

export async function readLibraryCache(): Promise<Library | null> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readonly');
      const request = transaction.objectStore(STORE).get(KEY);
      let result: Library | null = null;
      request.onsuccess = () => { result = isLibrary(request.result?.data) ? request.result.data : null; };
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally { db.close(); }
}

export function saveLibraryCache(data: Library): Promise<void> {
  const save = async () => {
    const db = await openDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(STORE, 'readwrite');
        transaction.objectStore(STORE).put({ data, savedAt: Date.now() }, KEY);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally { db.close(); }
  };
  const next = writeQueue.catch(() => {}).then(save);
  writeQueue = next;
  return next;
}
