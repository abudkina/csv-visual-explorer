import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildColumnSummary,
  fillRate,
  formatPercent,
  modeNumber,
  percentile,
  topFrequencies,
} from '../../src/lib/column-summary';
import type { ParsedDataset } from '../../src/lib/types';
import {
  addImportHistoryEntry,
  clearImportHistory,
  formatImportDate,
  loadImportHistory,
  removeImportHistoryEntry,
} from '../../src/lib/import-history';

const sampleDataset: ParsedDataset = {
  fileName: 't.csv',
  fileSize: 100,
  rowCount: 5,
  headers: ['имя', 'возраст', 'регион'],
  columns: [
    { name: 'имя', type: 'строка', index: 0, nullCount: 0, uniqueCount: 5 },
    { name: 'возраст', type: 'число', index: 1, nullCount: 0, uniqueCount: 4 },
    { name: 'регион', type: 'строка', index: 2, nullCount: 1, uniqueCount: 2 },
  ],
  rows: [
    ['Анна', '20', 'Москва'],
    ['Борис', '30', 'Москва'],
    ['Вика', '40', 'Казань'],
    ['Глеб', '30', 'Москва'],
    ['Даша', '50', ''],
  ],
};

describe('percentile / modeNumber', () => {
  it('считает квартили', () => {
    const sorted = [1, 2, 3, 4, 5];
    expect(percentile(sorted, 0.5)).toBe(3);
    expect(percentile(sorted, 0)).toBe(1);
    expect(percentile(sorted, 1)).toBe(5);
  });

  it('находит моду при повторах', () => {
    expect(modeNumber([1, 2, 2, 3])).toBe(2);
    expect(modeNumber([1, 2, 3])).toBeNull();
  });
});

describe('topFrequencies', () => {
  it('сортирует по убыванию частоты', () => {
    const top = topFrequencies(['а', 'б', 'а', 'а', 'б'], 2);
    expect(top[0]).toMatchObject({ value: 'а', count: 3 });
    expect(top[1]).toMatchObject({ value: 'б', count: 2 });
  });
});

describe('buildColumnSummary', () => {
  it('строит расширенную сводку для числа', () => {
    const s = buildColumnSummary(sampleDataset, 'возраст');
    expect(s).not.toBeNull();
    expect(s!.numeric).not.toBeNull();
    expect(s!.numeric!.mean).toBe(34);
    expect(s!.numeric!.median).toBe(30);
    expect(s!.numeric!.mode).toBe(30);
    expect(s!.numeric!.min).toBe(20);
    expect(s!.numeric!.max).toBe(50);
    expect(fillRate(s!)).toBe(1);
  });

  it('строит сводку для строки с топ-значениями', () => {
    const s = buildColumnSummary(sampleDataset, 'регион');
    expect(s!.type).toBe('строка');
    expect(s!.nullCount).toBe(1);
    expect(s!.topValues[0]!.value).toBe('Москва');
  });

  it('возвращает null для неизвестной колонки', () => {
    expect(buildColumnSummary(sampleDataset, 'нет')).toBeNull();
  });
});

describe('formatPercent', () => {
  it('форматирует долю', () => {
    expect(formatPercent(0.255)).toBe('25,5 %');
  });
});

describe('import-history', () => {
  beforeEach(() => {
    clearImportHistory();
  });

  it('добавляет и читает записи', () => {
    addImportHistoryEntry({
      fileName: 'a.csv',
      fileSize: 10,
      rowCount: 2,
      columnCount: 3,
      source: 'файл',
    });
    const list = loadImportHistory();
    expect(list).toHaveLength(1);
    expect(list[0]!.fileName).toBe('a.csv');
    expect(list[0]!.source).toBe('файл');
  });

  it('ограничивает размер и удаляет по id', () => {
    for (let i = 0; i < 25; i++) {
      addImportHistoryEntry({
        fileName: `f${i}.csv`,
        fileSize: i,
        rowCount: 1,
        columnCount: 1,
        source: 'демо',
      });
    }
    expect(loadImportHistory()).toHaveLength(20);
    const id = loadImportHistory()[0]!.id;
    removeImportHistoryEntry(id);
    expect(loadImportHistory()).toHaveLength(19);
    expect(loadImportHistory().find((e) => e.id === id)).toBeUndefined();
  });

  it('форматирует дату', () => {
    expect(formatImportDate('not-a-date')).toBe('—');
    expect(formatImportDate('2024-06-01T12:00:00.000Z')).not.toBe('—');
  });
});
