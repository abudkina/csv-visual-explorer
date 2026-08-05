/** Лимиты тарифов (демо SaaS) */

import type { PlanLimits } from './types';

/** Бесплатный тариф: до 1 МБ */
export const FREE_PLAN: PlanLimits = {
  maxFileBytes: 1 * 1024 * 1024,
  planName: 'Бесплатный',
};

/** Pro-тариф (демо): до 100 МБ */
export const PRO_PLAN: PlanLimits = {
  maxFileBytes: 100 * 1024 * 1024,
  planName: 'Про',
};

const STORAGE_KEY = 'csv-explorer-plan';

export function getActivePlan(): PlanLimits {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'pro') return PRO_PLAN;
  } catch {
    // LocalStorage недоступен — остаёмся на бесплатном
  }
  return FREE_PLAN;
}

export function setActivePlan(plan: 'free' | 'pro'): void {
  try {
    localStorage.setItem(STORAGE_KEY, plan);
  } catch {
    // игнорируем
  }
}

export function isProPlan(): boolean {
  return getActivePlan().planName === 'Про';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
}
