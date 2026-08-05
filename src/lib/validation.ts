/** Валидация загружаемых файлов */

import { formatBytes, getActivePlan } from './limits';
import type { AppError } from './types';

const ALLOWED_EXTENSIONS = ['.csv', '.tsv', '.txt'];
const ALLOWED_MIME = [
  'text/csv',
  'text/plain',
  'text/tab-separated-values',
  'application/vnd.ms-excel',
  'application/csv',
];

export function validateFile(file: File): AppError | null {
  if (!file) {
    return { code: 'NO_FILE', message: 'Файл не выбран. Перетащите CSV или нажмите «Выбрать файл».' };
  }

  const name = file.name.toLowerCase();
  const hasExt = ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext));
  const hasMime =
    !file.type ||
    ALLOWED_MIME.includes(file.type) ||
    file.type.startsWith('text/');

  if (!hasExt && !hasMime) {
    return {
      code: 'BAD_FORMAT',
      message: `Неподдерживаемый формат «${file.name}». Загрузите файл CSV, TSV или TXT.`,
    };
  }

  if (file.size === 0) {
    return {
      code: 'EMPTY',
      message: 'Файл пустой. Выберите CSV с данными.',
    };
  }

  const plan = getActivePlan();
  if (file.size > plan.maxFileBytes) {
    return {
      code: 'SIZE_LIMIT',
      message: `Файл ${formatBytes(file.size)} превышает лимит тарифа «${plan.planName}» (${formatBytes(plan.maxFileBytes)}). Перейдите на тариф «Про» или выберите файл поменьше.`,
    };
  }

  return null;
}

export function validateCsvText(text: string): AppError | null {
  if (!text || !text.trim()) {
    return {
      code: 'EMPTY_CONTENT',
      message: 'Содержимое файла пустое или содержит только пробелы.',
    };
  }

  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      code: 'TOO_FEW_ROWS',
      message: 'В файле недостаточно строк. Нужны заголовок и хотя бы одна строка данных.',
    };
  }

  return null;
}

export function validateUrl(url: string): AppError | null {
  const trimmed = url.trim();
  if (!trimmed) {
    return { code: 'EMPTY_URL', message: 'Введите адрес ссылки на файл CSV.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      code: 'BAD_URL',
      message: 'Некорректный адрес. Пример: https://сайт.рф/данные.csv',
    };
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return {
      code: 'BAD_PROTOCOL',
      message: 'Разрешены только адреса вида http и https.',
    };
  }

  return null;
}
