/**
 * Скрипт снятия скриншотов для README.
 * Запуск: npx playwright test tests/e2e/screenshots.spec.ts
 */
import { test } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../../docs/screenshots');

test('снимки интерфейса', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.screenshot({ path: path.join(outDir, '01-home.png'), fullPage: false });

  await page.getByRole('button', { name: 'Демо-данные' }).click();
  await page.getByRole('heading', { name: 'Набор данных' }).waitFor({ timeout: 15_000 });
  await page.screenshot({ path: path.join(outDir, '02-analytics.png'), fullPage: true });

  await page.getByLabel('Тип графика').selectOption('рассеяние');
  await page.locator('#сцена-рассеяния').waitFor({ state: 'visible' });
  await page.waitForTimeout(1200);
  await page.locator('#панель-графика').screenshot({
    path: path.join(outDir, '03-scatter.png'),
  });

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.screenshot({ path: path.join(outDir, '04-mobile.png'), fullPage: false });
});
