/** Главное приложение CSV Visual Explorer */

import { getNumericColumnNames } from './lib/column-types';
import { formatBytes, getActivePlan, isProPlan, setActivePlan } from './lib/limits';
import { logger } from './lib/logger';
import { buildXYSeries, formatStat } from './lib/statistics';
import { clearDataset, loadDataset, saveDataset } from './lib/storage';
import type { ChartKind, ColumnStats, CorrelationCell, ParsedDataset } from './lib/types';
import { validateFile, validateUrl } from './lib/validation';
import { destroyChart, renderChart } from './ui/charts';
import { renderHeatmap } from './ui/heatmap';
import { ScatterCanvas } from './ui/scatter';
import {
  correlationInWorker,
  parseInWorker,
  statsInWorker,
} from './workers/client';

export class App {
  private root: HTMLElement;
  private dataset: ParsedDataset | null = null;
  private stats: ColumnStats[] = [];
  private correlations: CorrelationCell[] = [];
  private scatter: ScatterCanvas | null = null;
  private chartKind: ChartKind = 'столбцы';

  constructor(root: HTMLElement) {
    this.root = root;
    this.renderShell();
    this.bindGlobal();
    void this.tryRestore();
  }

  private renderShell(): void {
    const plan = getActivePlan();
    this.root.innerHTML = `
      <a class="skip-link" href="#основное">Перейти к содержимому</a>
      <div class="app-shell">
        <header class="topbar">
          <div class="brand">
            <img src="/favicon.svg" width="40" height="40" alt="Логотип CSV Visual Explorer" />
            <div>
              <h1>CSV Visual Explorer</h1>
              <p>Бизнес-аналитика без кода — графики и корреляции из CSV</p>
            </div>
          </div>
          <div class="plan-badge" id="бейдж-тарифа" aria-live="polite">
            Тариф: <strong>${plan.planName}</strong> · до ${formatBytes(plan.maxFileBytes)}
          </div>
        </header>

        <main id="основное">
          <section class="hero-upload" id="зона-загрузки" aria-label="Загрузка файла CSV">
            <h2>Перетащите CSV сюда</h2>
            <p class="hint">Автоопределение типов колонок, статистика, тепловая карта корреляций и графики — всё в браузере, без сервера.</p>
            <div class="upload-actions">
              <button type="button" class="btn btn-primary" id="кнопка-выбрать">Выбрать файл</button>
              <button type="button" class="btn btn-ghost" id="кнопка-пример">Демо-данные</button>
            </div>
            <input class="file-input-hidden" type="file" id="поле-файла" accept=".csv,.tsv,.txt,text/csv,text/plain" aria-label="Поле выбора файла CSV" />

            <div class="url-row">
              <div class="field">
                <label for="поле-url">Или загрузите по ссылке</label>
                <input id="поле-url" type="url" placeholder="https://сайт.рф/данные.csv" autocomplete="off" />
              </div>
              <button type="button" class="btn btn-ghost" id="кнопка-url">Загрузить по ссылке</button>
            </div>

            <div id="блок-прогресса" class="progress hidden" role="status" aria-live="polite" aria-label="Идёт обработка">
              <span></span>
            </div>
            <div id="блок-ошибки" class="alert alert-error hidden" role="alert"></div>
            <div id="блок-инфо" class="alert alert-info hidden" role="status"></div>
          </section>

          <section id="панель-данных" class="panel hidden" aria-label="Сводка по данным"></section>
          <section id="панель-статистики" class="panel hidden" aria-label="Статистика"></section>
          <section id="панель-корреляции" class="panel hidden" aria-label="Матрица корреляции"></section>
          <section id="панель-графика" class="panel hidden" aria-label="Конструктор графиков"></section>
          <section id="панель-тарифов" class="panel" aria-label="Тарифы">
            <h2>Тарифы (демо)</h2>
            <div class="paywall">
              <article class="plan-card ${isProPlan() ? '' : 'is-active'}" id="карточка-бесплатный">
                <h3>Бесплатный</h3>
                <p class="price">0 ₽</p>
                <ul>
                  <li>Файлы до 1 МБ</li>
                  <li>Все типы графиков</li>
                  <li>Корреляции и статистика</li>
                </ul>
                <button type="button" class="btn btn-ghost" id="кнопка-бесплатный">Выбрать бесплатный</button>
              </article>
              <article class="plan-card ${isProPlan() ? 'is-active' : ''}" id="карточка-про">
                <h3>Про</h3>
                <p class="price">990 ₽/мес</p>
                <ul>
                  <li>Файлы до 100 МБ</li>
                  <li>Обработка в фоновом потоке</li>
                  <li>Сохранение сессии локально</li>
                </ul>
                <button type="button" class="btn btn-primary" id="кнопка-про">Активировать демо Про</button>
              </article>
            </div>
          </section>
        </main>

        <footer class="footer">
          <p>Данные не покидают ваш браузер · локальное хранилище · © CSV Visual Explorer</p>
        </footer>
      </div>
    `;
  }

  private bindGlobal(): void {
    const zone = this.$<HTMLElement>('зона-загрузки');
    const fileInput = this.$<HTMLInputElement>('поле-файла');

    this.$('кнопка-выбрать').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (file) void this.handleFile(file);
      fileInput.value = '';
    });

    zone.addEventListener('dragenter', (e) => this.onDrag(e, true));
    zone.addEventListener('dragover', (e) => this.onDrag(e, true));
    zone.addEventListener('dragleave', (e) => this.onDrag(e, false));
    zone.addEventListener('drop', (e) => {
      this.onDrag(e, false);
      const file = e.dataTransfer?.files?.[0];
      if (file) void this.handleFile(file);
    });

    this.$('кнопка-пример').addEventListener('click', () => void this.loadSample());
    this.$('кнопка-url').addEventListener('click', () => void this.loadFromUrl());
    this.$('кнопка-бесплатный').addEventListener('click', () => this.switchPlan('free'));
    this.$('кнопка-про').addEventListener('click', () => this.switchPlan('pro'));
  }

  private onDrag(e: DragEvent, over: boolean): void {
    e.preventDefault();
    e.stopPropagation();
    this.$('зона-загрузки').classList.toggle('is-dragover', over);
  }

  private $<T extends HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Элемент «${id}» не найден.`);
    return el as T;
  }

  private showError(message: string): void {
    const box = this.$('блок-ошибки');
    box.textContent = message;
    box.classList.remove('hidden');
    this.$('блок-инфо').classList.add('hidden');
    logger.warn('Ошибка пользователя', message);
  }

  private showInfo(message: string): void {
    const box = this.$('блок-инфо');
    box.textContent = message;
    box.classList.remove('hidden');
    this.$('блок-ошибки').classList.add('hidden');
  }

  private clearAlerts(): void {
    this.$('блок-ошибки').classList.add('hidden');
    this.$('блок-инфо').classList.add('hidden');
  }

  private setLoading(on: boolean): void {
    this.$('блок-прогресса').classList.toggle('hidden', !on);
  }

  private switchPlan(plan: 'free' | 'pro'): void {
    setActivePlan(plan);
    const active = getActivePlan();
    this.$('бейдж-тарифа').innerHTML =
      `Тариф: <strong>${active.planName}</strong> · до ${formatBytes(active.maxFileBytes)}`;
    this.$('карточка-бесплатный').classList.toggle('is-active', plan === 'free');
    this.$('карточка-про').classList.toggle('is-active', plan === 'pro');
    this.showInfo(
      plan === 'pro'
        ? 'Демо тарифа «Про» активировано. Можно загружать файлы до 100 МБ.'
        : 'Выбран бесплатный тариф. Лимит — 1 МБ.',
    );
  }

  private async tryRestore(): Promise<void> {
    const saved = await loadDataset();
    if (saved) {
      this.dataset = saved;
      await this.afterParse(`Восстановлен набор «${saved.fileName}» из локального хранилища.`);
    }
  }

  private async loadSample(): Promise<void> {
    this.clearAlerts();
    this.setLoading(true);
    try {
      const res = await fetch('/sample-data.csv');
      if (!res.ok) throw new Error('Не удалось загрузить демо-файл.');
      const text = await res.text();
      await this.parseText(text, 'sample-data.csv', new Blob([text]).size);
      this.showInfo('Загружены демо-данные о доходах и расходах.');
    } catch (err) {
      this.showError(err instanceof Error ? err.message : 'Ошибка загрузки демо-данных.');
    } finally {
      this.setLoading(false);
    }
  }

  private async loadFromUrl(): Promise<void> {
    const input = this.$<HTMLInputElement>('поле-url');
    const err = validateUrl(input.value);
    if (err) {
      this.showError(err.message);
      return;
    }

    this.clearAlerts();
    this.setLoading(true);
    try {
      const res = await fetch(input.value.trim());
      if (!res.ok) {
        throw new Error(`Адрес недоступен (код ${res.status}). Проверьте ссылку.`);
      }
      const text = await res.text();
      const name = input.value.trim().split('/').pop() || 'remote.csv';
      const size = new Blob([text]).size;
      const fake = new File([text], name, { type: 'text/csv' });
      const fileErr = validateFile(fake);
      if (fileErr) {
        this.showError(fileErr.message);
        return;
      }
      await this.parseText(text, name, size);
      this.showInfo(`Файл по ссылке загружен: ${name}`);
    } catch (err) {
      const msg =
        err instanceof TypeError
          ? 'Не удалось скачать файл. Возможны сетевая ошибка или ограничение безопасности браузера.'
          : err instanceof Error
            ? err.message
            : 'Неизвестная ошибка загрузки по ссылке.';
      this.showError(msg);
    } finally {
      this.setLoading(false);
    }
  }

  private async handleFile(file: File): Promise<void> {
    this.clearAlerts();
    const err = validateFile(file);
    if (err) {
      this.showError(err.message);
      return;
    }

    this.setLoading(true);
    try {
      const text = await file.text();
      await this.parseText(text, file.name, file.size);
      this.showInfo(`Файл «${file.name}» успешно обработан.`);
    } catch (e) {
      this.showError(e instanceof Error ? e.message : 'Не удалось прочитать файл.');
    } finally {
      this.setLoading(false);
    }
  }

  private async parseText(text: string, fileName: string, fileSize: number): Promise<void> {
    try {
      this.dataset = await parseInWorker(text, fileName, fileSize);
      await saveDataset(this.dataset);
      await this.afterParse();
    } catch (e) {
      throw new Error(e instanceof Error ? e.message : 'Ошибка разбора CSV.');
    }
  }

  private async afterParse(info?: string): Promise<void> {
    if (!this.dataset) return;
    this.setLoading(true);
    try {
      this.stats = await statsInWorker(
        this.dataset.headers,
        this.dataset.rows,
        this.dataset.columns,
      );
      const numeric = getNumericColumnNames(this.dataset.columns);
      this.correlations =
        numeric.length >= 2
          ? await correlationInWorker(this.dataset.headers, this.dataset.rows, numeric)
          : [];
      this.renderDataPanel();
      this.renderStatsPanel();
      this.renderCorrelationPanel();
      this.renderChartPanel();
      if (info) this.showInfo(info);
    } catch (e) {
      this.showError(e instanceof Error ? e.message : 'Ошибка расчёта аналитики.');
    } finally {
      this.setLoading(false);
    }
  }

  private renderDataPanel(): void {
    const panel = this.$('панель-данных');
    if (!this.dataset) {
      panel.classList.add('hidden');
      return;
    }
    const d = this.dataset;
    panel.classList.remove('hidden');
    panel.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:0.75rem;align-items:center;">
        <h2>Набор данных</h2>
        <button type="button" class="btn btn-danger" id="кнопка-сброс">Очистить данные</button>
      </div>
      <div class="meta-row">
        <span>Файл: <strong>${escape(d.fileName)}</strong></span>
        <span>Размер: <strong>${formatBytes(d.fileSize)}</strong></span>
        <span>Строк: <strong>${d.rowCount.toLocaleString('ru-RU')}</strong></span>
        <span>Колонок: <strong>${d.columns.length}</strong></span>
      </div>
      <div class="columns-table-wrap">
        <table class="data-table" aria-label="Типы колонок">
          <thead>
            <tr>
              <th scope="col">Колонка</th>
              <th scope="col">Тип</th>
              <th scope="col">Уникальных</th>
              <th scope="col">Пустых</th>
            </tr>
          </thead>
          <tbody>
            ${d.columns
              .map(
                (c) => `
              <tr>
                <td>${escape(c.name)}</td>
                <td><span class="type-pill">${c.type}</span></td>
                <td>${c.uniqueCount}</td>
                <td>${c.nullCount}</td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
    this.$('кнопка-сброс').addEventListener('click', () => void this.reset());
  }

  private renderStatsPanel(): void {
    const panel = this.$('панель-статистики');
    if (!this.stats.length) {
      panel.classList.add('hidden');
      return;
    }
    panel.classList.remove('hidden');
    panel.innerHTML = `
      <h2>Мгновенная статистика</h2>
      <div class="stats-grid">
        ${this.stats
          .map(
            (s) => `
          <article class="stat-card">
            <h3>${escape(s.column)}</h3>
            <dl class="stat-list">
              <dt>Среднее</dt><dd>${formatStat(s.mean)}</dd>
              <dt>Медиана</dt><dd>${formatStat(s.median)}</dd>
              <dt>Мин</dt><dd>${formatStat(s.min)}</dd>
              <dt>Макс</dt><dd>${formatStat(s.max)}</dd>
              <dt>Ст. откл.</dt><dd>${formatStat(s.stdDev)}</dd>
              <dt>Сумма</dt><dd>${formatStat(s.sum)}</dd>
            </dl>
          </article>`,
          )
          .join('')}
      </div>
    `;
  }

  private renderCorrelationPanel(): void {
    const panel = this.$('панель-корреляции');
    const numeric = this.dataset ? getNumericColumnNames(this.dataset.columns) : [];
    if (numeric.length < 2) {
      panel.classList.add('hidden');
      return;
    }
    panel.classList.remove('hidden');
    panel.innerHTML = `
      <h2>Матрица корреляции</h2>
      <p class="hint" style="margin-top:0;color:var(--text-muted)">Тепловая карта коэффициента Пирсона (−1 … +1)</p>
      <div class="heatmap" id="теплокарта" role="group" aria-label="Тепловая карта корреляций"></div>
    `;
    renderHeatmap(this.$('теплокарта'), this.correlations, numeric);
  }

  private renderChartPanel(): void {
    const panel = this.$('панель-графика');
    if (!this.dataset) {
      panel.classList.add('hidden');
      return;
    }
    const cols = this.dataset.columns;
    const numeric = getNumericColumnNames(cols);
    const yDefault = numeric[0] ?? cols[0]?.name ?? '';
    const xDefault = cols.find((c) => c.name !== yDefault)?.name ?? cols[0]?.name ?? '';

    panel.classList.remove('hidden');
    panel.innerHTML = `
      <h2>Конструктор графиков</h2>
      <div class="chart-controls">
        <div class="field">
          <label for="тип-графика">Тип графика</label>
          <select id="тип-графика" aria-label="Тип графика">
            <option value="столбцы">Столбцы</option>
            <option value="линия">Линия</option>
            <option value="рассеяние">Рассеяние</option>
          </select>
        </div>
        <div class="field">
          <label for="ось-x">Ось X</label>
          <select id="ось-x" aria-label="Колонка оси X">
            ${cols.map((c) => `<option value="${escapeAttr(c.name)}" ${c.name === xDefault ? 'selected' : ''}>${escape(c.name)} (${c.type})</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="ось-y">Ось Y</label>
          <select id="ось-y" aria-label="Колонка оси Y">
            ${cols.map((c) => `<option value="${escapeAttr(c.name)}" ${c.name === yDefault ? 'selected' : ''}>${escape(c.name)} (${c.type})</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="chart-wrap" id="обёртка-графика">
        <canvas id="холст-графика" aria-label="График данных"></canvas>
      </div>
      <div class="scatter-stage hidden" id="сцена-рассеяния" aria-label="Диаграмма рассеяния с анимацией">
        <div class="point-card" id="карточка-точки" role="tooltip"></div>
      </div>
    `;

    const redraw = (): void => this.drawCurrentChart();
    this.$('тип-графика').addEventListener('change', redraw);
    this.$('ось-x').addEventListener('change', redraw);
    this.$('ось-y').addEventListener('change', redraw);
    this.drawCurrentChart();
  }

  private drawCurrentChart(): void {
    if (!this.dataset) return;
    const kind = this.$<HTMLSelectElement>('тип-графика').value as ChartKind;
    const xName = this.$<HTMLSelectElement>('ось-x').value;
    const yName = this.$<HTMLSelectElement>('ось-y').value;
    this.chartKind = kind;

    const yCol = this.dataset.columns.find((c) => c.name === yName);
    if (!yCol || yCol.type !== 'число') {
      this.showError('Для оси Y выберите числовую колонку.');
      return;
    }

    const series = buildXYSeries(this.dataset.rows, this.dataset.columns, xName, yName);
    if (series.y.length === 0) {
      this.showError('Недостаточно числовых точек для построения графика.');
      return;
    }

    const chartWrap = this.$('обёртка-графика');
    const scatterStage = this.$('сцена-рассеяния');

    if (kind === 'рассеяние') {
      chartWrap.classList.add('hidden');
      scatterStage.classList.remove('hidden');
      destroyChart();
      if (this.scatter) {
        this.scatter.destroy();
        this.scatter = null;
      }
      // Пересоздаём карточку внутри сцены
      scatterStage.innerHTML = '<div class="point-card" id="карточка-точки" role="tooltip"></div>';
      this.scatter = new ScatterCanvas(scatterStage, this.$('карточка-точки'));
      this.scatter.setData({
        xLabel: xName,
        yLabel: yName,
        points: series.points,
      });
    } else {
      scatterStage.classList.add('hidden');
      chartWrap.classList.remove('hidden');
      if (this.scatter) {
        this.scatter.destroy();
        this.scatter = null;
      }
      const canvas = this.$<HTMLCanvasElement>('холст-графика');
      renderChart(canvas, kind, series.labels, series.y, xName, yName);
    }

    logger.info('График обновлён', { kind: this.chartKind, points: series.y.length });
  }

  private async reset(): Promise<void> {
    this.dataset = null;
    this.stats = [];
    this.correlations = [];
    destroyChart();
    if (this.scatter) {
      this.scatter.destroy();
      this.scatter = null;
    }
    await clearDataset();
    for (const id of [
      'панель-данных',
      'панель-статистики',
      'панель-корреляции',
      'панель-графика',
    ]) {
      this.$(id).classList.add('hidden');
      this.$(id).innerHTML = '';
    }
    this.showInfo('Данные очищены.');
  }
}

function escape(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(s: string): string {
  return escape(s).replace(/'/g, '&#39;');
}
