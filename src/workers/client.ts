/** Обёртка над Web Worker с промисами */

import CsvWorker from '../workers/csv.worker?worker';
import { logger } from '../lib/logger';
import type {
  ColumnInfo,
  ColumnStats,
  CorrelationCell,
  ParsedDataset,
  WorkerRequest,
  WorkerResponse,
} from '../lib/types';

let worker: Worker | null = null;
const pending = new Map<
  string,
  { resolve: (v: unknown) => void; reject: (e: Error) => void }
>();

function getWorker(): Worker {
  if (!worker) {
    worker = new CsvWorker();
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const data = event.data;
      const slot = pending.get(data.id);
      if (!slot) return;
      pending.delete(data.id);
      if (data.type === 'error') {
        slot.reject(new Error(data.message));
      } else {
        slot.resolve(data.payload);
      }
    };
    worker.onerror = (err) => {
      logger.error('Ошибка Web Worker', err);
      for (const [id, slot] of pending) {
        slot.reject(new Error('Сбой фонового обработчика данных.'));
        pending.delete(id);
      }
    };
  }
  return worker;
}

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function callWorker<T>(request: WorkerRequest): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    pending.set(request.id, {
      resolve: (v) => resolve(v as T),
      reject,
    });
    getWorker().postMessage(request);
  });
}

export async function parseInWorker(
  text: string,
  fileName: string,
  fileSize: number,
): Promise<ParsedDataset> {
  return callWorker<ParsedDataset>({
    type: 'parse',
    id: uid(),
    text,
    fileName,
    fileSize,
  });
}

export async function statsInWorker(
  headers: string[],
  rows: string[][],
  columns: ColumnInfo[],
): Promise<ColumnStats[]> {
  return callWorker<ColumnStats[]>({
    type: 'stats',
    id: uid(),
    headers,
    rows,
    columns,
  });
}

export async function correlationInWorker(
  headers: string[],
  rows: string[][],
  numericColumns: string[],
): Promise<CorrelationCell[]> {
  return callWorker<CorrelationCell[]>({
    type: 'correlation',
    id: uid(),
    headers,
    rows,
    numericColumns,
  });
}

export function terminateWorker(): void {
  if (worker) {
    worker.terminate();
    worker = null;
  }
}
