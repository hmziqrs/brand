import { onThemeChange, reducedMotion } from "./canvas.ts";

export type DotFieldOptions = {
  gap?: number;
  reach?: number;
};

export const dotAt = (x: number, y: number, mx: number, my: number, reach: number) => {
  const d = Math.hypot(x - mx, y - my);
  const k = Math.max(0, 1 - d / reach);
  const push = k * 8;
  return {
    x: k ? x + ((x - mx) / (d || 1)) * push : x,
    y: k ? y + ((y - my) / (d || 1)) * push : y,
    radius: 1 + k * 1.6,
    alpha: 0.2 + k * 0.6,
    hot: k > 0.75,
    k,
  };
};

const TAU = Math.PI * 2;

type DotFieldDraw = {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  gap: number;
  reach: number;
  reach2: number;
  activeX: number;
  activeY: number;
  fg: string;
  hot: string;
};

function drawIdleDot(ctx: CanvasRenderingContext2D, x: number, y: number, canBatch: boolean): void {
  if (canBatch) {
    ctx.moveTo(x + 1, y);
    ctx.arc(x, y, 1, 0, TAU);
  } else {
    ctx.beginPath();
    ctx.arc(x, y, 1, 0, TAU);
    ctx.fill();
  }
}

function renderDotField({ ctx, w, h, gap, reach, reach2, activeX, activeY, fg, hot }: DotFieldDraw): void {
  ctx.clearRect(0, 0, w, h);
  const activeDots: number[] = [];
  const canBatch = typeof ctx.moveTo === "function";
  ctx.fillStyle = fg;
  ctx.globalAlpha = 0.2;
  if (canBatch) ctx.beginPath();
  for (let y = gap / 2; y < h; y += gap) {
    const dy = y - activeY;
    const dy2 = dy * dy;
    for (let x = gap / 2; x < w; x += gap) {
      const dx = x - activeX;
      const d2 = dx * dx + dy2;
      if (d2 >= reach2) {
        drawIdleDot(ctx, x, y, canBatch);
      } else {
        const d = Math.sqrt(d2);
        const k = 1 - d / reach;
        const inv = d > 0 ? (k * 8) / d : 0;
        activeDots.push(x + dx * inv, y + dy * inv, 1 + k * 1.6, 0.2 + k * 0.6, k > 0.75 ? 1 : 0);
      }
    }
  }
  if (canBatch) ctx.fill();
  for (let i = 0; i < activeDots.length; i += 5) {
    ctx.globalAlpha = activeDots[i + 3] ?? 0.2;
    ctx.fillStyle = activeDots[i + 4] ? hot : fg;
    ctx.beginPath();
    ctx.arc(activeDots[i] ?? 0, activeDots[i + 1] ?? 0, activeDots[i + 2] ?? 1, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function mountDotField(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  { gap = 22, reach = 140 }: DotFieldOptions = {},
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const reduced = reducedMotion();
  const reach2 = reach * reach;
  let w = 0,
    h = 0,
    mx = -9999,
    my = -9999,
    raf = 0,
    visible = true,
    fg = "",
    hot = "";
  let rect: DOMRect | undefined;
  const invalidateRect = () => {
    rect = undefined;
  };
  const read = () => {
    const cs = getComputedStyle(host);
    fg = cs.color;
    hot = cs.getPropertyValue("--brand").trim() || fg;
  };
  const draw = () => {
    raf = 0;
    renderDotField({
      ctx,
      w,
      h,
      gap,
      reach,
      reach2,
      activeX: reduced ? -9999 : mx,
      activeY: reduced ? -9999 : my,
      fg,
      hot,
    });
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };
  const size = () => {
    invalidateRect();
    const r = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    read();
  };
  const move = (e: PointerEvent) => {
    if (!visible || document.hidden) return;
    const r = rect ?? (rect = host.getBoundingClientRect());
    mx = e.clientX - r.left;
    my = e.clientY - r.top;
    if (my >= -reach && my <= h + reach) kick();
  };
  const ro = new ResizeObserver(() => (size(), kick()));
  ro.observe(host);
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
  });
  io.observe(host);
  const off = onThemeChange(() => (read(), kick()));
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("scroll", invalidateRect, { passive: true });
  size();
  kick();
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    off();
    window.removeEventListener("pointermove", move);
    window.removeEventListener("scroll", invalidateRect);
  };
}
