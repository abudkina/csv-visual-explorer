import { test, expect } from '@playwright/test';

test.describe('CSV Visual Explorer', () => {
  test('главная страница на русском и кнопки работают', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'CSV Visual Explorer' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Выбрать файл' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Демо-данные' })).toBeVisible();
    await expect(page.getByText('Перетащите CSV сюда')).toBeVisible();

    await page.getByRole('button', { name: 'Активировать демо Про' }).click();
    await expect(page.getByText(/Демо тарифа «Про» активировано/)).toBeVisible();

    await page.getByRole('button', { name: 'Выбрать бесплатный' }).click();
    await expect(page.getByText(/Выбран бесплатный тариф/)).toBeVisible();
  });

  test('загрузка демо-данных показывает статистику и график', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Демо-данные' }).click();
    await expect(page.getByRole('heading', { name: 'Набор данных' })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole('heading', { name: 'Мгновенная статистика' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Матрица корреляции' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Конструктор графиков' })).toBeVisible();

    await page.getByLabel('Тип графика').selectOption('линия');
    await page.getByLabel('Тип графика').selectOption('рассеяние');
    await expect(page.locator('#сцена-рассеяния')).toBeVisible();

    await page.getByRole('button', { name: 'Очистить данные' }).click();
    await expect(page.getByText('Данные очищены.')).toBeVisible();
  });

  test('загрузка файла через input', async ({ page }) => {
    await page.goto('/');
    const csv = `имя,возраст,доход
Анна,28,72000
Борис,34,95000
Виктория,41,110000
`;
    await page.locator('#поле-файла').setInputFiles({
      name: 'тест.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csv, 'utf-8'),
    });
    await expect(page.getByRole('heading', { name: 'Набор данных' })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByRole('heading', { name: 'Мгновенная статистика' })).toBeVisible();
  });

  test('валидация URL показывает ошибку на русском', async ({ page }) => {
    await page.goto('/');
    await page.locator('#поле-url').fill('это-не-url');
    await page.getByRole('button', { name: 'Загрузить по ссылке' }).click();
    await expect(page.getByRole('alert')).toContainText(/Некорректный адрес/);
  });

  test('отклонение неверного формата файла', async ({ page }) => {
    await page.goto('/');
    await page.locator('#поле-файла').setInputFiles({
      name: 'картинка.png',
      mimeType: 'image/png',
      buffer: Buffer.from([137, 80, 78, 71]),
    });
    await expect(page.getByRole('alert')).toContainText(/Неподдерживаемый формат/);
  });

  test('адаптив 320px — основные элементы видны', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'CSV Visual Explorer' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Демо-данные' })).toBeVisible();
    await page.getByRole('button', { name: 'Демо-данные' }).click();
    await expect(page.getByRole('heading', { name: 'Набор данных' })).toBeVisible({
      timeout: 15_000,
    });
  });
});
