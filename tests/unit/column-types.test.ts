import { describe, expect, it } from 'vitest';
import {
  buildColumnInfos,
  detectColumnType,
  isDateValue,
  parseNumber,
} from '../../src/lib/column-types';

describe('parseNumber', () => {
  it('парсит обычные числа', () => {
    expect(parseNumber('42')).toBe(42);
    expect(parseNumber('-3.5')).toBe(-3.5);
  });

  it('парсит числа с запятой', () => {
    expect(parseNumber('3,14')).toBeCloseTo(3.14);
    expect(parseNumber('1.234,56')).toBeCloseTo(1234.56);
  });

  it('возвращает null для строк', () => {
    expect(parseNumber('Москва')).toBeNull();
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('null')).toBeNull();
  });

  it('убирает валюту и проценты', () => {
    expect(parseNumber('₽1000')).toBe(1000);
    expect(parseNumber('15%')).toBe(15);
  });
});

describe('detectColumnType', () => {
  it('определяет числовую колонку', () => {
    expect(detectColumnType(['1', '2', '3', '4', '5'])).toBe('число');
  });

  it('определяет строковую колонку', () => {
    expect(detectColumnType(['А', 'Б', 'В', 'Г', 'Д'])).toBe('строка');
  });

  it('определяет дату', () => {
    expect(
      detectColumnType([
        '2024-01-01',
        '2024-02-01',
        '2024-03-01',
        '2024-04-01',
        '2024-05-01',
      ]),
    ).toBe('дата');
  });

  it('при смешанных данных выбирает строку', () => {
    expect(detectColumnType(['1', 'привет', 'мир', 'тест', 'ок'])).toBe('строка');
  });
});

describe('isDateValue', () => {
  it('распознаёт ISO и точки', () => {
    expect(isDateValue('2024-01-15')).toBe(true);
    expect(isDateValue('15.01.2024')).toBe(true);
  });

  it('отклоняет обычный текст', () => {
    expect(isDateValue('Казань')).toBe(false);
  });
});

describe('buildColumnInfos', () => {
  it('строит метаданные колонок', () => {
    const headers = ['имя', 'возраст'];
    const rows = [
      ['Анна', '28'],
      ['Борис', '34'],
      ['', '41'],
    ];
    const cols = buildColumnInfos(headers, rows);
    expect(cols).toHaveLength(2);
    expect(cols[0]!.type).toBe('строка');
    expect(cols[0]!.nullCount).toBe(1);
    expect(cols[1]!.type).toBe('число');
  });
});
