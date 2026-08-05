/** Типы данных приложения CSV Visual Explorer */

export type ColumnType = 'число' | 'строка' | 'дата';

export interface ColumnInfo {
  name: string;
  type: ColumnType;
  index: number;
  nullCount: number;
  uniqueCount: number;
}

export interface ColumnStats {
  column: string;
  count: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  stdDev: number;
  sum: number;
}

export interface ParsedDataset {
  headers: string[];
  rows: string[][];
  columns: ColumnInfo[];
  rowCount: number;
  fileName: string;
  fileSize: number;
}

export type ChartKind = 'линия' | 'столбцы' | 'рассеяние';

export interface ChartConfig {
  kind: ChartKind;
  xColumn: string;
  yColumn: string;
  colorColumn?: string;
}

export interface CorrelationCell {
  x: string;
  y: string;
  value: number;
}

export interface AppError {
  code: string;
  message: string;
}

export interface WorkerParseRequest {
  type: 'parse';
  id: string;
  text: string;
  fileName: string;
  fileSize: number;
}

export interface WorkerStatsRequest {
  type: 'stats';
  id: string;
  headers: string[];
  rows: string[][];
  columns: ColumnInfo[];
}

export interface WorkerCorrelationRequest {
  type: 'correlation';
  id: string;
  headers: string[];
  rows: string[][];
  numericColumns: string[];
}

export type WorkerRequest =
  | WorkerParseRequest
  | WorkerStatsRequest
  | WorkerCorrelationRequest;

export interface WorkerSuccessResponse {
  type: 'success';
  id: string;
  payload: unknown;
}

export interface WorkerErrorResponse {
  type: 'error';
  id: string;
  message: string;
}

export type WorkerResponse = WorkerSuccessResponse | WorkerErrorResponse;

export interface PlanLimits {
  maxFileBytes: number;
  planName: string;
}
