/** Web Worker: парсинг CSV, статистика и корреляции вне UI-потока */

import { parseCsvText } from '../lib/csv-parser';
import { buildCorrelationMatrix } from '../lib/correlation';
import { computeAllStats } from '../lib/statistics';
import type {
  ColumnInfo,
  WorkerRequest,
  WorkerResponse,
} from '../lib/types';

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  try {
    let payload: unknown;

    switch (msg.type) {
      case 'parse': {
        const result = parseCsvText(msg.text, msg.fileName, msg.fileSize);
        if (!result.ok) {
          post({ type: 'error', id: msg.id, message: result.message });
          return;
        }
        payload = result.dataset;
        break;
      }
      case 'stats': {
        payload = computeAllStats(msg.headers, msg.rows, msg.columns);
        break;
      }
      case 'correlation': {
        const columns = inferColumns(msg.headers, msg.rows, msg.numericColumns);
        payload = buildCorrelationMatrix(msg.rows, columns, msg.numericColumns);
        break;
      }
      default:
        post({
          type: 'error',
          id: (msg as WorkerRequest).id,
          message: 'Неизвестная операция воркера.',
        });
        return;
    }

    post({ type: 'success', id: msg.id, payload });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Внутренняя ошибка обработки данных.';
    post({ type: 'error', id: msg.id, message });
  }
};

function post(response: WorkerResponse): void {
  self.postMessage(response);
}

/** Минимальные ColumnInfo для корреляции по именам */
function inferColumns(
  headers: string[],
  _rows: string[][],
  numericColumns: string[],
): ColumnInfo[] {
  return headers.map((name, index) => ({
    name,
    type: numericColumns.includes(name) ? 'число' : 'строка',
    index,
    nullCount: 0,
    uniqueCount: 0,
  }));
}
