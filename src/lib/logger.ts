/** Простой логгер без console.log в продакшене */

type LogLevel = 'отладка' | 'инфо' | 'предупреждение' | 'ошибка';

const LEVEL_ORDER: Record<LogLevel, number> = {
  отладка: 0,
  инфо: 1,
  предупреждение: 2,
  ошибка: 3,
};

const MIN_LEVEL: LogLevel =
  import.meta.env.DEV ? 'отладка' : 'предупреждение';

function shouldLog(level: LogLevel): boolean {
  return LEVEL_ORDER[level] >= LEVEL_ORDER[MIN_LEVEL];
}

function write(level: LogLevel, message: string, details?: unknown): void {
  if (!shouldLog(level)) return;

  const stamp = new Date().toISOString();
  const line = `[${stamp}] [${level}] ${message}`;

  switch (level) {
    case 'ошибка':
      console.error(line, details ?? '');
      break;
    case 'предупреждение':
      console.warn(line, details ?? '');
      break;
    default:
      // В режиме разработки используем console.info (не console.log)
      console.info(line, details ?? '');
  }
}

export const logger = {
  debug(message: string, details?: unknown): void {
    write('отладка', message, details);
  },
  info(message: string, details?: unknown): void {
    write('инфо', message, details);
  },
  warn(message: string, details?: unknown): void {
    write('предупреждение', message, details);
  },
  error(message: string, details?: unknown): void {
    write('ошибка', message, details);
  },
};
