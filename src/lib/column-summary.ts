/** Расширенная сводка по колонке */

import { extractNumericSeries, parseNumber } from './column-types';
import { formatStat, mean, median, stdDev } from './statistics';
import type { ColumnInfo, ParsedDataset } from './types';

export interface ValueFrequency {
  value: string;
  count: number;
  share: number;
}

export interface ExtendedColumnSummary {
  name: string;
  type: ColumnInfo['type'];
  totalRows: number;
  filledCount: number;
  nullCount: number;
  uniqueCount: number;
  /** Числовые метрики (только для type === 'число') */
  numeric: {
    mean: number;
    median: number;
    mode: number | null;
    min: number;
    max: number;
    range: number;
    q1: number;
    q3: number;
    iqr: number;
    stdDev: number;
    variance: number;
    sum: number;
  } | null;
  /** Топ значений (для строки/даты; для числа — топ округлённых) */
  topValues: ValueFrequency[];
  /** Крайние даты (для type === 'дата') */
  dateRange: { min: string; max: string } | null;
}

export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return NaN;
  if (sorted.length === 1) return sorted[0]!;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo]!;
  const w = idx - lo;
  return sorted[lo]! * (1 - w) + sorted[hi]! * w;
}

export function modeNumber(values: number[]): number | null {
  if (values.length === 0) return null;
  const freq = new Map<number, number>();
  let best: number | null = null;
  let bestCount = 0;
  for (const v of values) {
    const key = Number(v.toFixed(6));
    const c = (freq.get(key) ?? 0) + 1;
    freq.set(key, c);
    if (c > bestCount) {
      bestCount = c;
      best = key;
    }
  }
  return bestCount >= 2 ? best : null;
}

export function topFrequencies(
  values: string[],
  limit = 8,
): ValueFrequency[] {
  const freq = new Map<string, number>();
  for (const v of values) {
    const key = v.trim();
    if (!key) continue;
    freq.set(key, (freq.get(key) ?? 0) + 1);
  }
  const total = [...freq.values()].reduce((a, b) => a + b, 0) || 1;
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'))
    .slice(0, limit)
    .map(([value, count]) => ({
      value,
      count,
      share: count / total,
    }));
}

export function buildColumnSummary(
  dataset: ParsedDataset,
  columnName: string,
): ExtendedColumnSummary | null {
  const col = dataset.columns.find((c) => c.name === columnName);
  if (!col) return null;

  const raw = dataset.rows.map((r) => String(r[col.index] ?? '').trim());
  const filled = raw.filter(Boolean);
  const totalRows = dataset.rowCount;

  let numeric: ExtendedColumnSummary['numeric'] = null;
  let dateRange: ExtendedColumnSummary['dateRange'] = null;
  let topSource = filled;

  if (col.type === 'число') {
    const series = extractNumericSeries(dataset.rows, dataset.columns, columnName);
    const sorted = [...series].sort((a, b) => a - b);
    const sd = stdDev(series);
    const q1 = percentile(sorted, 0.25);
    const q3 = percentile(sorted, 0.75);
    numeric = {
      mean: mean(series),
      median: median(series),
      mode: modeNumber(series),
      min: sorted[0] ?? NaN,
      max: sorted[sorted.length - 1] ?? NaN,
      range: (sorted[sorted.length - 1] ?? NaN) - (sorted[0] ?? NaN),
      q1,
      q3,
      iqr: q3 - q1,
      stdDev: sd,
      variance: sd * sd,
      sum: series.reduce((a, b) => a + b, 0),
    };
    topSource = series.map((n) => formatStat(n, 2));
  } else if (col.type === 'дата') {
    const dates = filled
      .map((v) => ({ raw: v, t: Date.parse(v.includes('.') ? v.split('.').reverse().join('-') : v) }))
      .filter((d) => Number.isFinite(d.t))
      .sort((a, b) => a.t - b.t);
    if (dates.length) {
      dateRange = {
        min: dates[0]!.raw,
        max: dates[dates.length - 1]!.raw,
      };
    }
  }

  return {
    name: col.name,
    type: col.type,
    totalRows,
    filledCount: filled.length,
    nullCount: col.nullCount,
    uniqueCount: col.uniqueCount,
    numeric,
    topValues: topFrequencies(topSource),
    dateRange,
  };
}

/** Доля заполненности 0…1 */
export function fillRate(summary: ExtendedColumnSummary): number {
  if (summary.totalRows === 0) return 0;
  return summary.filledCount / summary.totalRows;
}

export function formatPercent(share: number): string {
  if (!Number.isFinite(share)) return '—';
  return `${(share * 100).toFixed(1).replace('.', ',')} %`;
}

/** Проверка числового значения строки (для тестов/UI) */
export function isNumericCell(value: string): boolean {
  return parseNumber(value) !== null;
}
