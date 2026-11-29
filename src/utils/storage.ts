"use client";

const DB_NAME = "ImagineRE_DB";
const STORE_NAME = "keyvalue";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || !window.indexedDB) {
    return Promise.reject(new Error("IndexedDB not available"));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
  });

  return dbPromise;
}

/**
 * Cheap check to avoid running JSON.stringify on multi-MB base64 payloads
 * (which blocks the main thread and makes the page freeze).
 */
function hasHeavyInlineMedia(value: unknown, depth = 0): boolean {
  if (depth > 5 || value == null) return false;
  if (typeof value === "string") {
    return value.length > 50_000 || (value.startsWith("data:") && value.length > 4_000);
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      if (hasHeavyInlineMedia(value[i], depth + 1)) return true;
    }
    return false;
  }
  if (typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) {
      if (hasHeavyInlineMedia(v, depth + 1)) return true;
    }
  }
  return false;
}

export async function setPersistentItem(key: string, value: any): Promise<void> {
  if (typeof window === "undefined") return;

  // 1. Save to IndexedDB FIRST and WAIT for the transaction to commit
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
    });
  } catch (e) {
    console.error("IndexedDB write error:", e);
  }

  // 2. Mirror to localStorage ONLY for small non-media payloads (never stringify base64 images)
  try {
    if (hasHeavyInlineMedia(value)) {
      localStorage.removeItem(key);
      return;
    }
    const jsonString = typeof value === "string" ? value : JSON.stringify(value);
    if (jsonString.length < 300_000) {
      localStorage.setItem(key, jsonString);
    } else {
      localStorage.removeItem(key);
    }
  } catch (e) {
    try {
      localStorage.removeItem(key);
    } catch (_) {}
  }
}

export async function getPersistentItem<T>(key: string, fallback: T): Promise<T> {
  if (typeof window === "undefined") return fallback;

  // Try reading from IndexedDB first (highest storage capacity)
  try {
    const db = await openDB();
    const val = await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (val !== undefined && val !== null) {
      return val as T;
    }
  } catch (e) {
    console.warn("IndexedDB read error, falling back to localStorage:", e);
  }

  // Fallback to localStorage
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      return JSON.parse(stored) as T;
    }
  } catch (e) {}

  return fallback;
}

export async function removePersistentItem(key: string): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(key);
  } catch (e) {}

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("IndexedDB delete aborted"));
    });
  } catch (e) {
    console.error("IndexedDB delete error:", e);
  }
}
