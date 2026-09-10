import { openDB, IDBPDatabase } from 'idb';

const DB_NAME = 'eduprova-crypto';
const STORE_NAME = 'keys';

// In-memory fallback in case IndexedDB fails or is not supported (e.g. Incognito mode / browser errors)
const memoryStore = new Map<string, any>();
let useMemoryFallback = false;

export async function getCryptoDB(): Promise<IDBPDatabase | null> {
  if (useMemoryFallback) return null;
  try {
    return await openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  } catch (err) {
    console.warn('[E2EE] IndexedDB not available, falling back to in-memory key storage:', err);
    useMemoryFallback = true;
    return null;
  }
}

export async function storePrivateKey(keyId: string, key: CryptoKey) {
  const db = await getCryptoDB();
  if (!db) {
    memoryStore.set(keyId, key);
    return;
  }
  try {
    await db.put(STORE_NAME, key, keyId);
  } catch (err) {
    console.warn('[E2EE] Failed to store private key in IndexedDB, using memory:', err);
    memoryStore.set(keyId, key);
  }
}

export async function getPrivateKey(keyId: string): Promise<CryptoKey | undefined> {
  const db = await getCryptoDB();
  if (!db) {
    return memoryStore.get(keyId);
  }
  try {
    return await db.get(STORE_NAME, keyId);
  } catch (err) {
    console.warn('[E2EE] Failed to get private key from IndexedDB, using memory:', err);
    return memoryStore.get(keyId);
  }
}

export async function storeSessionKey(sessionId: string, key: CryptoKey) {
  const db = await getCryptoDB();
  const storageId = `session_${sessionId}`;
  if (!db) {
    memoryStore.set(storageId, key);
    return;
  }
  try {
    await db.put(STORE_NAME, key, storageId);
  } catch (err) {
    console.warn('[E2EE] Failed to store session key in IndexedDB, using memory:', err);
    memoryStore.set(storageId, key);
  }
}

export async function getSessionKey(sessionId: string): Promise<CryptoKey | undefined> {
  const db = await getCryptoDB();
  const storageId = `session_${sessionId}`;
  if (!db) {
    return memoryStore.get(storageId);
  }
  try {
    return await db.get(STORE_NAME, storageId);
  } catch (err) {
    console.warn('[E2EE] Failed to get session key from IndexedDB, using memory:', err);
    return memoryStore.get(storageId);
  }
}

export async function deleteSessionKey(sessionId: string): Promise<void> {
  const db = await getCryptoDB();
  const storageId = `session_${sessionId}`;
  memoryStore.delete(storageId);
  if (!db) return;
  try {
    await db.delete(STORE_NAME, storageId);
  } catch (err) {
    console.warn('[E2EE] Failed to delete session key from IndexedDB:', err);
  }
}

