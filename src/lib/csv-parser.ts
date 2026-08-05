/** Парсинг CSV через PapaParse (используется и в воркере, и в тестах) */

import Papa from 'papaparse';
import { buildColumnInfos } from './column-types';
import { validateCsvText } from './validation';
import type { ParsedDataset } from './types';

export interface ParseResult {
  ok: true;
  dataset: ParsedDataset;
}

export interface ParseFail {
  ok: false;
  message: string;
}

export function parseCsvText(
  text: string,
  fileName: string,
  fileSize: number,
): ParseResult | ParseFail {
  const validation = validateCsvText(text);
  if (validation) {
    return { ok: false, message: validation.message };
  }

  const parsed = Papa.parse<string[]>(text, {
    header: false,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
  });

  if (parsed.errors.length > 0) {
    const first = parsed.errors[0]!;
    return {
      ok: false,
      message: `Ошибка разбора CSV (строка ${first.row ?? '?'}): ${translatePapaError(first.message)}`,
    };
  }

  const data = parsed.data;
  if (!data.length) {
    return { ok: false, message: 'Не удалось прочитать данные из файла.' };
  }

  const headers = (data[0] ?? []).map((h, i) => {
    const name = String(h ?? '').trim();
    return name || `Колонка ${i + 1}`;
  });

  // Уникализация заголовков
  const seen = new Map<string, number>();
  const uniqueHeaders = headers.map((h) => {
    const count = seen.get(h) ?? 0;
    seen.set(h, count + 1);
    return count === 0 ? h : `${h}_${count + 1}`;
  });

  const rows = data.slice(1).map((row) => {
    const cells: string[] = [];
    for (let i = 0; i < uniqueHeaders.length; i++) {
      cells.push(String(row[i] ?? '').trim());
    }
    return cells;
  });

  if (rows.length === 0) {
    return {
      ok: false,
      message: 'В файле есть только заголовок — добавьте строки с данными.',
    };
  }

  const columns = buildColumnInfos(uniqueHeaders, rows);

  return {
    ok: true,
    dataset: {
      headers: uniqueHeaders,
      rows,
      columns,
      rowCount: rows.length,
      fileName,
      fileSize,
    },
  };
}

function translatePapaError(msg: string): string {
  const map: Record<string, string> = {
    'Too few fields': 'Слишком мало полей в строке',
    'Too many fields': 'Слишком много полей в строке',
    'UndetectableDelimiter': 'Не удалось определить разделитель',
  };
  for (const [en, ru] of Object.entries(map)) {
    if (msg.includes(en)) return ru;
  }
  // Общее сообщение без английского текста в UI
  return 'повреждённая или неполная строка';
}
