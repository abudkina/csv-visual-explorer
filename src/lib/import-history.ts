/** История импортов CSV (LocalStorage) */

import { logger } from './logger';

export type ImportSource = 'файл' | 'ссылка' | 'демо' | 'восстановление';

export interface ImportHistoryEntry {
  id: string;
  fileName: string;
  fileSize: number;
  rowCount: number;
  columnCount: number;
  importedAt: string;
  source: ImportSource;
}

const HISTORY_KEY = 'csv-explorer-import-history';
const MAX_ENTRIES = 20;

export function loadImportHistory(): ImportHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ImportHistoryEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidEntry);
  } catch (err) {
    logger.warn('Не удалось прочитать историю импортов', err);
    return [];
  }
}

export function saveImportHistory(entries: ImportHistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch (err) {
    logger.warn('Не удалось сохранить историю импортов', err);
  }
}

export function addImportHistoryEntry(
  entry: Omit<ImportHistoryEntry, 'id' | 'importedAt'> & {
    id?: string;
    importedAt?: string;
  },
): ImportHistoryEntry[] {
  const full: ImportHistoryEntry = {
    id: entry.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    fileName: entry.fileName,
    fileSize: entry.fileSize,
    rowCount: entry.rowCount,
    columnCount: entry.columnCount,
    source: entry.source,
    importedAt: entry.importedAt ?? new Date().toISOString(),
  };

  const next = [full, ...loadImportHistory().filter((e) => e.id !== full.id)].slice(
    0,
    MAX_ENTRIES,
  );
  saveImportHistory(next);
  return next;
}

export function clearImportHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch (err) {
    logger.warn('Не удалось очистить историю импортов', err);
  }
}

export function removeImportHistoryEntry(id: string): ImportHistoryEntry[] {
  const next = loadImportHistory().filter((e) => e.id !== id);
  saveImportHistory(next);
  return next;
}

export function formatImportDate(iso: string): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '—';
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isValidEntry(e: unknown): e is ImportHistoryEntry {
  if (!e || typeof e !== 'object') return false;
  const o = e as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.fileName === 'string' &&
    typeof o.fileSize === 'number' &&
    typeof o.rowCount === 'number' &&
    typeof o.columnCount === 'number' &&
    typeof o.importedAt === 'string' &&
    typeof o.source === 'string'
  );
}
