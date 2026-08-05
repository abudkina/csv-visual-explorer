/** Матрица корреляции Пирсона */

import { extractNumericSeries, parseNumber } from './column-types';
import type { ColumnInfo, CorrelationCell } from './types';
import { mean, stdDev } from './statistics';

/**
 * Корреляция Пирсона между двумя рядами одинаковой длины.
 * Возвращает NaN, если дисперсия нулевая или мало точек.
 */
export function pearson(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length < 2) return NaN;

  const ma = mean(a);
  const mb = mean(b);
  const sa = stdDev(a);
  const sb = stdDev(b);
  if (sa === 0 || sb === 0) return NaN;

  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += (a[i]! - ma) * (b[i]! - mb);
  }
  return sum / ((a.length - 1) * sa * sb);
}

/** Парные значения без пропусков по двум колонкам */
export function pairedSeries(
  rows: string[][],
  columns: ColumnInfo[],
  nameA: string,
  nameB: string,
): { a: number[]; b: number[] } {
  const colA = columns.find((c) => c.name === nameA);
  const colB = columns.find((c) => c.name === nameB);
  if (!colA || !colB) return { a: [], b: [] };

  const a: number[] = [];
  const b: number[] = [];
  for (const row of rows) {
    const va = parseNumber(row[colA.index] ?? '');
    const vb = parseNumber(row[colB.index] ?? '');
    if (va !== null && vb !== null) {
      a.push(va);
      b.push(vb);
    }
  }
  return { a, b };
}

export function buildCorrelationMatrix(
  rows: string[][],
  columns: ColumnInfo[],
  numericColumns: string[],
): CorrelationCell[] {
  const cells: CorrelationCell[] = [];

  for (let i = 0; i < numericColumns.length; i++) {
    for (let j = 0; j < numericColumns.length; j++) {
      const x = numericColumns[i]!;
      const y = numericColumns[j]!;
      if (i === j) {
        cells.push({ x, y, value: 1 });
        continue;
      }
      const { a, b } = pairedSeries(rows, columns, x, y);
      cells.push({ x, y, value: pearson(a, b) });
    }
  }

  return cells;
}

/** Цвет ячейки тепловой карты: от синего (−1) через нейтральный к коралловому (+1) */
export function correlationColor(value: number): string {
  if (!Number.isFinite(value)) return 'rgba(148, 163, 184, 0.35)';
  const t = Math.max(-1, Math.min(1, value));
  if (t >= 0) {
    const a = 0.15 + t * 0.75;
    return `rgba(15, 118, 110, ${a.toFixed(3)})`;
  }
  const a = 0.15 + Math.abs(t) * 0.75;
  return `rgba(190, 74, 54, ${a.toFixed(3)})`;
}

export function formatCorrelation(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return value.toFixed(2);
}

/** Утилита для тестов: корреляция колонки самой с собой через extract */
export function selfCorrelation(
  rows: string[][],
  columns: ColumnInfo[],
  name: string,
): number {
  const series = extractNumericSeries(rows, columns, name);
  return pearson(series, series);
}
