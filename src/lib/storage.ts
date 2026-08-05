/** LocalStorage / IndexedDB для кэша последнего набора данных */

import { logger } from './logger';
import type { ParsedDataset } from './types';

const LS_META = 'csv-explorer-meta';
const IDB_NAME = 'csv-visual-explorer';
const IDB_STORE = 'datasets';
const IDB_KEY = 'last';

export interface StoredMeta {
  fileName: string;
  fileSize: number;
  rowCount: number;
  savedAt: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDataset(dataset: ParsedDataset): Promise<void> {
  try {
    const meta: StoredMeta = {
      fileName: dataset.fileName,
      fileSize: dataset.fileSize,
      rowCount: dataset.rowCount,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(LS_META, JSON.stringify(meta));

    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataset, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    logger.info('Набор данных сохранён локально', meta);
  } catch (err) {
    logger.warn('Не удалось сохранить набор данных', err);
  }
}

export async function loadDataset(): Promise<ParsedDataset | null> {
  try {
    const db = await openDb();
    const data = await new Promise<ParsedDataset | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve((req.result as ParsedDataset) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return data;
  } catch (err) {
    logger.warn('Не удалось загрузить сохранённый набор', err);
    return null;
  }
}

export function loadMeta(): StoredMeta | null {
  try {
    const raw = localStorage.getItem(LS_META);
    if (!raw) return null;
    return JSON.parse(raw) as StoredMeta;
  } catch {
    return null;
  }
}

export async function clearDataset(): Promise<void> {
  try {
    localStorage.removeItem(LS_META);
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (err) {
    logger.warn('Не удалось очистить хранилище', err);
  }
}
