/** Тепловая карта корреляций */

import { correlationColor, formatCorrelation } from '../lib/correlation';
import type { CorrelationCell } from '../lib/types';

export function renderHeatmap(
  container: HTMLElement,
  cells: CorrelationCell[],
  columns: string[],
): void {
  container.innerHTML = '';
  if (columns.length === 0) {
    container.innerHTML = '<p class="hint">Числовых колонок недостаточно для матрицы корреляции.</p>';
    return;
  }

  const n = columns.length;
  container.style.gridTemplateColumns = `minmax(72px, 120px) repeat(${n}, minmax(56px, 1fr))`;

  // Угловая ячейка
  const corner = document.createElement('div');
  corner.className = 'heatmap-cell heatmap-label';
  corner.textContent = '';
  corner.setAttribute('aria-hidden', 'true');
  container.appendChild(corner);

  for (const col of columns) {
    const head = document.createElement('div');
    head.className = 'heatmap-cell heatmap-label';
    head.textContent = col;
    head.title = col;
    container.appendChild(head);
  }

  for (const rowName of columns) {
    const rowLabel = document.createElement('div');
    rowLabel.className = 'heatmap-cell heatmap-label';
    rowLabel.textContent = rowName;
    rowLabel.title = rowName;
    container.appendChild(rowLabel);

    for (const colName of columns) {
      const cell = cells.find((c) => c.x === colName && c.y === rowName);
      const value = cell?.value ?? NaN;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'heatmap-cell';
      el.style.background = correlationColor(value);
      el.textContent = formatCorrelation(value);
      el.setAttribute(
        'aria-label',
        `Корреляция ${rowName} и ${colName}: ${formatCorrelation(value)}`,
      );
      el.title = `${rowName} × ${colName}: ${formatCorrelation(value)}`;
      container.appendChild(el);
    }
  }
}
