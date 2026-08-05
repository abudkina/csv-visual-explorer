/** Построение графиков Chart.js */

import {
  Chart,
  LineController,
  BarController,
  LineElement,
  BarElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import type { ChartKind } from '../lib/types';

Chart.register(
  LineController,
  BarController,
  LineElement,
  BarElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
  Filler,
);

let chart: Chart | null = null;

export function destroyChart(): void {
  if (chart) {
    chart.destroy();
    chart = null;
  }
}

export function renderChart(
  canvas: HTMLCanvasElement,
  kind: ChartKind,
  labels: string[],
  values: number[],
  xLabel: string,
  yLabel: string,
): void {
  destroyChart();

  const limitedLabels = labels.slice(0, 500);
  const limitedValues = values.slice(0, 500);

  const common = {
    labels: limitedLabels,
    datasets: [
      {
        label: yLabel,
        data: limitedValues,
        borderColor: '#2dd4bf',
        backgroundColor: kind === 'столбцы' ? 'rgba(20, 184, 166, 0.55)' : 'rgba(20, 184, 166, 0.15)',
        pointBackgroundColor: '#5eead4',
        pointRadius: kind === 'линия' ? 3 : 0,
        tension: 0.25,
        fill: kind === 'линия',
      },
    ],
  };

  chart = new Chart(canvas, {
    type: kind === 'столбцы' ? 'bar' : 'line',
    data: common,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 650,
      },
      plugins: {
        legend: {
          labels: { color: '#ecfdf5', font: { family: 'Manrope' } },
        },
        tooltip: {
          callbacks: {
            title(items) {
              return items[0]?.label ?? '';
            },
            label(item) {
              return `${yLabel}: ${item.formattedValue}`;
            },
          },
        },
      },
      scales: {
        x: {
          title: { display: true, text: xLabel, color: '#9cb9b2' },
          ticks: { color: '#9cb9b2', maxRotation: 45, autoSkip: true, maxTicksLimit: 12 },
          grid: { color: 'rgba(167, 243, 208, 0.08)' },
        },
        y: {
          title: { display: true, text: yLabel, color: '#9cb9b2' },
          ticks: { color: '#9cb9b2' },
          grid: { color: 'rgba(167, 243, 208, 0.08)' },
        },
      },
    },
  });
}
