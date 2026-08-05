import { describe, expect, it } from 'vitest';
import { validateCsvText, validateFile, validateUrl } from '../../src/lib/validation';
import { setActivePlan } from '../../src/lib/limits';

describe('validateFile', () => {
  it('отклоняет пустой файл', () => {
    const f = new File([''], 'пустой.csv', { type: 'text/csv' });
    Object.defineProperty(f, 'size', { value: 0 });
    const err = validateFile(f);
    expect(err?.code).toBe('EMPTY');
    expect(err?.message).toMatch(/пустой/i);
  });

  it('принимает csv', () => {
    setActivePlan('free');
    const f = new File(['a,b\n1,2'], 'данные.csv', { type: 'text/csv' });
    expect(validateFile(f)).toBeNull();
  });

  it('отклоняет неподдерживаемый формат', () => {
    const f = new File(['bin'], 'фото.png', { type: 'image/png' });
    expect(validateFile(f)?.code).toBe('BAD_FORMAT');
  });

  it('проверяет лимит бесплатного тарифа', () => {
    setActivePlan('free');
    const big = new File([new Uint8Array(1.5 * 1024 * 1024)], 'большой.csv', {
      type: 'text/csv',
    });
    const err = validateFile(big);
    expect(err?.code).toBe('SIZE_LIMIT');
    expect(err?.message).toMatch(/лимит/i);
  });
});

describe('validateCsvText', () => {
  it('требует минимум две строки', () => {
    expect(validateCsvText('только заголовок')?.code).toBe('TOO_FEW_ROWS');
  });

  it('принимает валидный текст', () => {
    expect(validateCsvText('a,b\n1,2')).toBeNull();
  });
});

describe('validateUrl', () => {
  it('проверяет пустой и битый URL', () => {
    expect(validateUrl('')?.code).toBe('EMPTY_URL');
    expect(validateUrl('не-url')?.code).toBe('BAD_URL');
  });

  it('принимает https', () => {
    expect(validateUrl('https://example.com/a.csv')).toBeNull();
  });

  it('отклоняет ftp', () => {
    expect(validateUrl('ftp://x.com/a.csv')?.code).toBe('BAD_PROTOCOL');
  });
});
