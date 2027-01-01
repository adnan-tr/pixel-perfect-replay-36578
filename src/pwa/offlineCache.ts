/**
 * Offline read-cache for GroceryAI.
 *
 * Justification: cache the last server-confirmed pantry/shopping summaries so
 * the app can render labeled stale data when offline. NO mutations are queued —
 * the backend lacks idempotency support for pantry/shopping writes, so offline
 * writes would risk duplicates. Users see a clear "offline — showing last
 * synced data" state instead.
 *
 * Isolation: every record is keyed by `${userId}:${householdId}`. Reading or
 * writing across scopes is impossible by construction; switching accounts or
 * households reads a different key. No credentials, tokens, or cookies stored.
 *
 * Schema versioning: DB_VERSION constant; onversionchange/upgradeneeded only
 * ever adds stores or indexes, never removes user data implicitly.
 */

const DB_NAME = 'groceryai-offline-cache';
const DB_VERSION = 1;
const STORE_NAME = 'summaries';

export interface OfflineSummary {
  key: string;
  userId: string;
  householdId: string;
  pantryItemCount: number;
  lowStockCount: number;
  expiringSoonCount: number;
  activeShoppingListName: string | null;
  activeShoppingItemCount: number;
  syncedAt: string;
}

function scopeKey(userId: string, householdId: string): string {
  return `${userId}:${householdId}`;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        store.createIndex('by_scope', ['userId', 'householdId'], { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveSummary(
  userId: string,
  householdId: string,
  data: Omit<OfflineSummary, 'key' | 'userId' | 'householdId' | 'syncedAt'>
): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const record: OfflineSummary = {
      ...data,
      key: scopeKey(userId, householdId),
      userId,
      householdId,
      syncedAt: new Date().toISOString(),
    };
    const request = store.put(record);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}

export async function getSummary(userId: string, householdId: string): Promise<OfflineSummary | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(scopeKey(userId, householdId));
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}

export async function clearScope(userId: string, householdId: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(scopeKey(userId, householdId));
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}