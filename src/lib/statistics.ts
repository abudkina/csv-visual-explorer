/** Описательная статистика по числовым колонкам */

import { extractNumericSeries, parseNumber } from './column-types';
import type { ColumnInfo, ColumnStats } from './types';

export function mean(values: number[]): number {
  if (values.length === 0) return NaN;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1]! + sorted[mid]!) / 2;
  }
  return sorted[mid]!;
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance =
    values.reduce((acc, v) => acc + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

export function computeColumnStats(values: number[], column: string): ColumnStats | null {
  if (values.length === 0) return null;
  return {
    column,
    count: values.length,
    mean: mean(values),
    median: median(values),
    min: Math.min(...values),
    max: Math.max(...values),
    stdDev: stdDev(values),
    sum: values.reduce((a, b) => a + b, 0),
  };
}

export function computeAllStats(
  headers: string[],
  rows: string[][],
  columns: ColumnInfo[],
): ColumnStats[] {
  const numeric = columns.filter((c) => c.type === 'число');
  const result: ColumnStats[] = [];
  for (const col of numeric) {
    const series = extractNumericSeries(rows, columns, col.name);
    const stats = computeColumnStats(series, col.name);
    if (stats) result.push(stats);
  }
  // headers используется для стабильности порядка (если колонка есть в headers)
  return result.sort(
    (a, b) => headers.indexOf(a.column) - headers.indexOf(b.column),
  );
}

export function formatStat(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 1_000_000) return value.toExponential(2);
  return Number(value.toFixed(digits)).toLocaleString('ru-RU');
}

/** Парсинг пары точек для scatter / line / bar */
export function buildXYSeries(
  rows: string[][],
  columns: ColumnInfo[],
  xName: string,
  yName: string,
): { labels: string[]; x: number[]; y: number[]; points: { x: number; y: number; label: string }[] } {
  const xCol = columns.find((c) => c.name === xName);
  const yCol = columns.find((c) => c.name === yName);
  if (!xCol || !yCol) {
    return { labels: [], x: [], y: [], points: [] };
  }

  const labels: string[] = [];
  const x: number[] = [];
  const y: number[] = [];
  const points: { x: number; y: number; label: string }[] = [];

  rows.forEach((row, i) => {
    const xv = parseNumber(row[xCol.index] ?? '');
    const yv = parseNumber(row[yCol.index] ?? '');
    const label = String(row[xCol.index] ?? `#${i + 1}`);

    if (yCol.type === 'число' && yv === null) return;

    if (xCol.type === 'число') {
      if (xv === null || yv === null) return;
      x.push(xv);
      y.push(yv);
      labels.push(label);
      points.push({ x: xv, y: yv, label });
    } else {
      if (yv === null) return;
      const xi = labels.length;
      x.push(xi);
      y.push(yv);
      labels.push(label);
      points.push({ x: xi, y: yv, label });
    }
  });

  return { labels, x, y, points };
}
