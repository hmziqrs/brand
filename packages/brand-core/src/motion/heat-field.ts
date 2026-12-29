import { bayer8, onThemeChange, reducedMotion } from "./canvas.ts";

export type HeatFieldOptions = {
  base: Element;
  hot: Element;
  cell?: number;
  lens?: number;
  lift?: number;
};

export const heatLevel = (fx: number, fy: number, t: number) => {
  const wave =
    0.16 * Math.sin(fx * 9 + t * 0.35) +
    0.12 * Math.sin(fx * 23 - fy * 7 + t * 0.6) +
    0.08 * Math.sin((fx + fy) * 31 - t * 0.9);
  return Math.pow(fy, 1.6) * 1.05 + wave * fy;
};

type HeatDraw = {
  ctx: CanvasRenderingContext2D;
  canvas: HTMLCanvasElement;
  cell: number;
  lens: number;
  lift: number;
  p: { x: number; y: number; e: number };
  base: string;
  hot: string;
  dpr: number;
};

function pointerHeat(cx: number, dy2: number, heat: { px: number; e: number; cutoff2: number; r2: number }): number {
  const dx = cx - heat.px;
  const d2 = dx * dx + dy2;
  return d2 < heat.cutoff2 ? heat.e * Math.exp(-d2 / heat.r2) : 0;
}

function drawHeatField({ ctx, canvas, cell, lens, lift, p, base, hot, dpr }: HeatDraw, time: number) {
  const W = canvas.width;
  const H = canvas.height;
  const step = cell * dpr;
  const half = step * 0.5;
  const cols = Math.ceil(W / step);
  const rows = Math.ceil(H / step);
  const invCols = 1 / Math.max(1, cols);
  const invRows = 1 / Math.max(1, rows - 1);
  const r2 = (lens * dpr) ** 2;
  const heat = { px: p.x * dpr, e: p.e, cutoff2: r2 * 6, r2 };
  const py = p.y * dpr;
  const hasPointer = p.e > 0.001;
  const t = time / 1000;
  ctx.clearRect(0, 0, W, H);
  let lastFill = "";
  for (let y = 0; y < rows; y++) {
    const fy = y * invRows;
    const cy = y * step + half;
    const dy2 = (cy - py) ** 2;
    for (let x = 0; x < cols; x++) {
      const cx = x * step + half;
      const near = hasPointer ? pointerHeat(cx, dy2, heat) : 0;
      const v = heatLevel(x * invCols, fy, t) + near * lift;
      if (v <= bayer8(x, y)) continue;
      const fill = near > 0.35 ? hot : base;
      if (fill !== lastFill) {
        lastFill = fill;
        ctx.fillStyle = fill;
      }
      ctx.globalAlpha = v >= 1.167 ? 1 : 0.3 + v * 0.6;
      const s = step * (0.5 + (near > 0.833 ? 0.25 : near * 0.3));
      ctx.fillRect(cx - s * 0.5, cy - s * 0.5, s, s);
    }
  }
  ctx.globalAlpha = 1;
}

export function mountHeatField(
  canvas: HTMLCanvasElement,
  { base: baseEl, hot: hotEl, cell = 8, lens = 170, lift = 0.9 }: HeatFieldOptions,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const reduced = reducedMotion();
  let base = "";
  let hot = "";
  const read = () => {
    base = getComputedStyle(baseEl).color;
    hot = getComputedStyle(hotEl).color;
  };
  read();
  let raf = 0;
  let visible = true;
  let last = 0;
  let dpr = 1;
  let rect: DOMRect | undefined;
  const p = { x: -9999, y: -9999, tx: -9999, ty: -9999, e: 0, te: 0 };
  const draw = (time: number) => drawHeatField({ ctx, canvas, cell, lens, lift, p, base, hot, dpr }, time);
  const invalidateRect = () => {
    rect = undefined;
  };

  const size = () => {
    invalidateRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    draw(performance.now());
  };

  const loop = (now: number) => {
    raf = 0;
    if (!visible || document.hidden) return;
    p.x += (p.tx - p.x) * 0.18;
    p.y += (p.ty - p.y) * 0.18;
    p.e += (p.te - p.e) * 0.08;
    if (now - last > 40) {
      last = now;
      draw(now);
    }
    raf = requestAnimationFrame(loop);
  };
  const onVisibility = () => {
    if (!document.hidden && visible && !reduced && !raf) raf = requestAnimationFrame(loop);
  };

  const move = (e: PointerEvent) => {
    if (!visible || document.hidden) return;
    const r = rect ?? (rect = canvas.getBoundingClientRect());
    p.tx = e.clientX - r.left;
    p.ty = e.clientY - r.top;
    if (p.x < -9000) {
      p.x = p.tx;
      p.y = p.ty;
    }
    p.te =
      e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - lens && e.clientY <= r.bottom + lens ? 1 : 0;
    if (reduced) {
      p.x = p.tx;
      p.y = p.ty;
      p.e = p.te;
      draw(0);
    }
  };

  size();
  if (!reduced) raf = requestAnimationFrame(loop);
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("scroll", invalidateRect, { passive: true });
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((x) => x.isIntersecting);
    if (visible && !document.hidden && !reduced && !raf) raf = requestAnimationFrame(loop);
  });
  io.observe(canvas);
  document.addEventListener("visibilitychange", onVisibility);
  const off = onThemeChange(() => {
    read();
    draw(performance.now());
  });
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("scroll", invalidateRect);
    document.removeEventListener("visibilitychange", onVisibility);
    ro.disconnect();
    io.disconnect();
    off();
  };
}
