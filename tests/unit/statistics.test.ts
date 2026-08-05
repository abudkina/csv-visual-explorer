import { describe, expect, it } from 'vitest';
import {
  computeColumnStats,
  mean,
  median,
  stdDev,
  formatStat,
  buildXYSeries,
} from '../../src/lib/statistics';
import type { ColumnInfo } from '../../src/lib/types';

describe('mean / median / stdDev', () => {
  it('считает среднее', () => {
    expect(mean([1, 2, 3, 4])).toBe(2.5);
  });

  it('считает медиану для чётного и нечётного', () => {
    expect(median([1, 3, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });

  it('считает стандартное отклонение', () => {
    expect(stdDev([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 2);
  });

  it('обрабатывает пустые массивы', () => {
    expect(Number.isNaN(mean([]))).toBe(true);
    expect(Number.isNaN(median([]))).toBe(true);
    expect(stdDev([1])).toBe(0);
  });
});

describe('computeColumnStats', () => {
  it('возвращает полный набор метрик', () => {
    const stats = computeColumnStats([10, 20, 30], 'доход');
    expect(stats).not.toBeNull();
    expect(stats!.mean).toBe(20);
    expect(stats!.min).toBe(10);
    expect(stats!.max).toBe(30);
    expect(stats!.sum).toBe(60);
  });

  it('null для пустого ряда', () => {
    expect(computeColumnStats([], 'x')).toBeNull();
  });
});

describe('formatStat', () => {
  it('форматирует по-русски', () => {
    expect(formatStat(1234.567)).toMatch(/1/);
    expect(formatStat(NaN)).toBe('—');
  });
});

describe('buildXYSeries', () => {
  const columns: ColumnInfo[] = [
    { name: 'категория', type: 'строка', index: 0, nullCount: 0, uniqueCount: 2 },
    { name: 'значение', type: 'число', index: 1, nullCount: 0, uniqueCount: 2 },
    { name: 'x', type: 'число', index: 2, nullCount: 0, uniqueCount: 2 },
  ];
  const rows = [
    ['А', '10', '1'],
    ['Б', '20', '2'],
    ['В', '', '3'],
  ];

  it('строит серию для категории и числа', () => {
    const s = buildXYSeries(rows, columns, 'категория', 'значение');
    expect(s.y).toEqual([10, 20]);
    expect(s.labels).toEqual(['А', 'Б']);
  });

  it('строит точки рассеяния для двух чисел', () => {
    const s = buildXYSeries(rows, columns, 'x', 'значение');
    expect(s.points).toHaveLength(2);
    expect(s.points[0]).toMatchObject({ x: 1, y: 10 });
  });
});
