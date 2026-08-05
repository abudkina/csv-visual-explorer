import { describe, expect, it, beforeEach } from 'vitest';
import { formatBytes, FREE_PLAN, getActivePlan, isProPlan, setActivePlan } from '../../src/lib/limits';

describe('limits', () => {
  beforeEach(() => {
    setActivePlan('free');
  });

  it('по умолчанию бесплатный', () => {
    expect(getActivePlan()).toEqual(FREE_PLAN);
    expect(isProPlan()).toBe(false);
  });

  it('переключает на Про', () => {
    setActivePlan('pro');
    expect(isProPlan()).toBe(true);
    expect(getActivePlan().maxFileBytes).toBe(100 * 1024 * 1024);
  });

  it('форматирует байты по-русски', () => {
    expect(formatBytes(500)).toBe('500 Б');
    expect(formatBytes(2048)).toMatch(/КБ/);
    expect(formatBytes(2 * 1024 * 1024)).toMatch(/МБ/);
  });
});
