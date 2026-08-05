import { describe, expect, it } from 'vitest';
import {
  pearson,
  buildCorrelationMatrix,
  correlationColor,
  formatCorrelation,
  pairedSeries,
} from '../../src/lib/correlation';
import type { ColumnInfo } from '../../src/lib/types';

describe('pearson', () => {
  it('идеальная положительная корреляция', () => {
    expect(pearson([1, 2, 3, 4], [2, 4, 6, 8])).toBeCloseTo(1, 8);
  });

  it('идеальная отрицательная корреляция', () => {
    expect(pearson([1, 2, 3, 4], [8, 6, 4, 2])).toBeCloseTo(-1, 8);
  });

  it('NaN при нулевой дисперсии', () => {
    expect(Number.isNaN(pearson([1, 1, 1], [2, 3, 4]))).toBe(true);
  });

  it('NaN при коротких рядах', () => {
    expect(Number.isNaN(pearson([1], [2]))).toBe(true);
  });
});

describe('buildCorrelationMatrix', () => {
  const columns: ColumnInfo[] = [
    { name: 'a', type: 'число', index: 0, nullCount: 0, uniqueCount: 3 },
    { name: 'b', type: 'число', index: 1, nullCount: 0, uniqueCount: 3 },
  ];
  const rows = [
    ['1', '2'],
    ['2', '4'],
    ['3', '6'],
  ];

  it('диагональ равна 1', () => {
    const cells = buildCorrelationMatrix(rows, columns, ['a', 'b']);
    expect(cells.find((c) => c.x === 'a' && c.y === 'a')!.value).toBe(1);
    expect(cells.find((c) => c.x === 'a' && c.y === 'b')!.value).toBeCloseTo(1);
  });
});

describe('pairedSeries', () => {
  it('отбрасывает пропуски', () => {
    const columns: ColumnInfo[] = [
      { name: 'a', type: 'число', index: 0, nullCount: 0, uniqueCount: 2 },
      { name: 'b', type: 'число', index: 1, nullCount: 0, uniqueCount: 2 },
    ];
    const { a, b } = pairedSeries(
      [
        ['1', '2'],
        ['', '3'],
        ['4', '5'],
      ],
      columns,
      'a',
      'b',
    );
    expect(a).toEqual([1, 4]);
    expect(b).toEqual([2, 5]);
  });
});

describe('correlationColor / format', () => {
  it('форматирует и красит', () => {
    expect(formatCorrelation(0.456)).toBe('0.46');
    expect(formatCorrelation(NaN)).toBe('—');
    expect(correlationColor(1)).toContain('15, 118, 110');
    expect(correlationColor(-1)).toContain('190, 74, 54');
  });
});
