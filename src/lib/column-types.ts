/** Автоопределение типов колонок */

import type { ColumnInfo, ColumnType } from './types';

const DATE_PATTERNS = [
  /^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?$/,
  /^\d{2}\.\d{2}\.\d{4}$/,
  /^\d{2}\/\d{2}\/\d{4}$/,
  /^\d{4}\/\d{2}\/\d{2}$/,
];

/** Нормализация числа с учётом запятой как десятичного разделителя */
export function parseNumber(value: string): number | null {
  if (value == null) return null;
  const raw = String(value).trim();
  if (!raw || raw === '-' || raw === '—' || raw.toLowerCase() === 'null' || raw.toLowerCase() === 'nan') {
    return null;
  }

  // Убираем пробелы-разделители тысяч и валютные символы
  let cleaned = raw
    .replace(/\s/g, '')
    .replace(/[₽$€£¥]/g, '')
    .replace(/%$/, '');

  // 1.234,56 → 1234.56
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d+,\d+$/.test(cleaned)) {
    cleaned = cleaned.replace(',', '.');
  } else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/,/g, '');
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function isDateValue(value: string): boolean {
  const raw = String(value).trim();
  if (!raw) return false;
  if (!DATE_PATTERNS.some((p) => p.test(raw))) {
    // ISO / Date.parse fallback только для явных дат
    if (!/\d{4}/.test(raw) || !/[.\-/T]/.test(raw)) return false;
  }
  const t = Date.parse(raw.includes('.') ? raw.split('.').reverse().join('-') : raw);
  return Number.isFinite(t);
}

function classifyValue(value: string): ColumnType | 'пусто' {
  const raw = String(value ?? '').trim();
  if (!raw) return 'пусто';
  if (parseNumber(raw) !== null) return 'число';
  if (isDateValue(raw)) return 'дата';
  return 'строка';
}

/**
 * Определяет тип колонки по большинству непустых значений.
 * Приоритет при ничьей: строка > дата > число.
 */
export function detectColumnType(values: string[]): ColumnType {
  const counts: Record<ColumnType, number> = {
    число: 0,
    строка: 0,
    дата: 0,
  };

  let nonEmpty = 0;
  for (const v of values) {
    const kind = classifyValue(v);
    if (kind === 'пусто') continue;
    nonEmpty += 1;
    counts[kind] += 1;
  }

  if (nonEmpty === 0) return 'строка';

  // Нужно ≥ 70% значений одного типа
  const threshold = nonEmpty * 0.7;
  if (counts.число >= threshold) return 'число';
  if (counts.дата >= threshold) return 'дата';
  return 'строка';
}

export function buildColumnInfos(headers: string[], rows: string[][]): ColumnInfo[] {
  return headers.map((name, index) => {
    const values = rows.map((r) => r[index] ?? '');
    const type = detectColumnType(values);
    const nullCount = values.filter((v) => !String(v).trim()).length;
    const unique = new Set(values.map((v) => String(v).trim()).filter(Boolean));
    return {
      name,
      type,
      index,
      nullCount,
      uniqueCount: unique.size,
    };
  });
}

export function getNumericColumnNames(columns: ColumnInfo[]): string[] {
  return columns.filter((c) => c.type === 'число').map((c) => c.name);
}

export function extractNumericSeries(
  rows: string[][],
  columns: ColumnInfo[],
  columnName: string,
): number[] {
  const col = columns.find((c) => c.name === columnName);
  if (!col) return [];
  const result: number[] = [];
  for (const row of rows) {
    const n = parseNumber(row[col.index] ?? '');
    if (n !== null) result.push(n);
  }
  return result;
}
