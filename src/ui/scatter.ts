/** Scatter plot с анимацией «разлетающихся» точек и карточкой при наведении */

export interface ScatterPoint {
  x: number;
  y: number;
  label: string;
}

export interface ScatterOptions {
  xLabel: string;
  yLabel: string;
  points: ScatterPoint[];
}

interface AnimPoint {
  targetX: number;
  targetY: number;
  curX: number;
  curY: number;
  label: string;
  dataX: number;
  dataY: number;
  vx: number;
  vy: number;
}

export class ScatterCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  private offscreen: OffscreenCanvas | null = null;
  private points: AnimPoint[] = [];
  private raf = 0;
  private opts: ScatterOptions = { xLabel: 'X', yLabel: 'Y', points: [] };
  private card: HTMLElement;
  private dpr = 1;
  private padding = { top: 24, right: 20, bottom: 40, left: 52 };
  private hovering = -1;
  private startedAt = 0;

  constructor(stage: HTMLElement, card: HTMLElement) {
    this.card = card;
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'Диаграмма рассеяния');
    stage.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Не удалось создать контекст холста.');
    this.ctx = ctx;

    if (typeof OffscreenCanvas !== 'undefined') {
      this.offscreen = new OffscreenCanvas(1, 1);
    }

    this.canvas.addEventListener('pointermove', this.onMove);
    this.canvas.addEventListener('pointerleave', this.onLeave);
    window.addEventListener('resize', this.onResize);
  }

  setData(opts: ScatterOptions): void {
    this.opts = opts;
    this.resize();
    this.initPoints();
    this.startedAt = performance.now();
    this.start();
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    window.removeEventListener('resize', this.onResize);
    this.canvas.remove();
  }

  private onResize = (): void => {
    this.resize();
    this.layoutTargets();
  };

  private onLeave = (): void => {
    this.hovering = -1;
    this.card.classList.remove('is-visible');
  };

  private onMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let best = -1;
    let bestDist = 14;

    for (let i = 0; i < this.points.length; i++) {
      const p = this.points[i]!;
      const d = Math.hypot(p.curX - mx, p.curY - my);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }

    this.hovering = best;
    if (best >= 0) {
      const p = this.points[best]!;
      this.card.innerHTML = `<strong>${escapeHtml(p.label)}</strong>${escapeHtml(this.opts.xLabel)}: <span>${formatNum(p.dataX)}</span><br/>${escapeHtml(this.opts.yLabel)}: <span>${formatNum(p.dataY)}</span>`;
      this.card.style.left = `${p.curX}px`;
      this.card.style.top = `${p.curY}px`;
      this.card.classList.add('is-visible');
    } else {
      this.card.classList.remove('is-visible');
    }
  };

  private resize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    (this.ctx as CanvasRenderingContext2D).setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.offscreen) {
      this.offscreen.width = this.canvas.width;
      this.offscreen.height = this.canvas.height;
    }
  }

  private initPoints(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const cx = parent.clientWidth / 2;
    const cy = parent.clientHeight / 2;

    this.points = this.opts.points.slice(0, 2000).map((p) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 6;
      return {
        targetX: cx,
        targetY: cy,
        curX: cx,
        curY: cy,
        label: p.label,
        dataX: p.x,
        dataY: p.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
      };
    });
    this.layoutTargets();
  }

  private layoutTargets(): void {
    const parent = this.canvas.parentElement;
    if (!parent || this.points.length === 0) return;

    const w = parent.clientWidth;
    const h = parent.clientHeight;
    const { left, right, top, bottom } = this.padding;
    const plotW = w - left - right;
    const plotH = h - top - bottom;

    const xs = this.points.map((p) => p.dataX);
    const ys = this.points.map((p) => p.dataY);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const dx = maxX - minX || 1;
    const dy = maxY - minY || 1;

    for (const p of this.points) {
      p.targetX = left + ((p.dataX - minX) / dx) * plotW;
      p.targetY = top + (1 - (p.dataY - minY) / dy) * plotH;
    }
  }

  private start(): void {
    cancelAnimationFrame(this.raf);
    const tick = (now: number): void => {
      this.draw(now);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private draw(now: number): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    const ctx = this.ctx as CanvasRenderingContext2D;
    const elapsed = now - this.startedAt;
    const burstMs = 700;
    const settle = Math.min(1, Math.max(0, (elapsed - burstMs) / 900));

    ctx.clearRect(0, 0, w, h);
    this.drawAxes(ctx, w, h);

    for (const p of this.points) {
      if (elapsed < burstMs) {
        // Фаза разлёта из центра
        p.curX += p.vx;
        p.curY += p.vy;
        p.vx *= 0.98;
        p.vy *= 0.98;
      } else {
        // Слет к целевым координатам
        p.curX += (p.targetX - p.curX) * (0.08 + settle * 0.12);
        p.curY += (p.targetY - p.curY) * (0.08 + settle * 0.12);
      }

      ctx.beginPath();
      ctx.fillStyle = 'rgba(45, 212, 191, 0.85)';
      ctx.arc(p.curX, p.curY, this.hovering >= 0 && this.points[this.hovering] === p ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.hovering >= 0) {
      const p = this.points[this.hovering]!;
      ctx.beginPath();
      ctx.strokeStyle = '#ecfdf5';
      ctx.lineWidth = 2;
      ctx.arc(p.curX, p.curY, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawAxes(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const { left, right, top, bottom } = this.padding;
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, h - bottom);
    ctx.lineTo(w - right, h - bottom);
    ctx.stroke();

    ctx.fillStyle = '#9cb9b2';
    ctx.font = '12px Manrope, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.opts.xLabel, (left + w - right) / 2, h - 12);
    ctx.save();
    ctx.translate(14, (top + h - bottom) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(this.opts.yLabel, 0, 0);
    ctx.restore();
  }
}

function formatNum(n: number): string {
  return Number(n.toFixed(3)).toLocaleString('ru-RU');
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
