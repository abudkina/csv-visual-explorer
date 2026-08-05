import { describe, expect, it } from 'vitest';
import { parseCsvText } from '../../src/lib/csv-parser';

describe('parseCsvText', () => {
  it('парсит простой CSV', () => {
    const result = parseCsvText('имя,возраст\nАнна,28\nБорис,34', 't.csv', 100);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.dataset.rowCount).toBe(2);
    expect(result.dataset.columns[1]!.type).toBe('число');
  });

  it('уникализирует дубли заголовков', () => {
    const result = parseCsvText('a,a\n1,2', 't.csv', 10);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.dataset.headers).toEqual(['a', 'a_2']);
  });

  it('ошибка на пустом содержимом', () => {
    const result = parseCsvText('   ', 't.csv', 0);
    expect(result.ok).toBe(false);
  });

  it('ошибка без строк данных', () => {
    const result = parseCsvText('только,заголовок\n', 't.csv', 20);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.message).toMatch(/заголовок|строк/i);
  });
});
