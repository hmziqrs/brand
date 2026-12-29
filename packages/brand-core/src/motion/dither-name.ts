import { onThemeChange, reducedMotion, sansFamily } from "./canvas.ts";

type DitherState = {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  off: HTMLCanvasElement;
  offCtx: CanvasRenderingContext2D | null;
  name: string;
  block: number;
  onHeight?: (height: number) => void;
  colors: { fresh: string; light: string };
  size: number;
  w: number;
  h: number;
  cols: number;
  rows: number;
  cover: Float32Array;
  mark: Float32Array;
  t: number;
  pointer: { x: number; y: number; k: number } | null;
};

function layoutDither(state: DitherState) {
  const { host, canvas, ctx, off, offCtx: o, name, block, onHeight } = state;
  if (!o) return;
  state.w = Math.max(1, Math.round(host.getBoundingClientRect().width));
  state.size = ditherBlock(state.w, block);
  const family = sansFamily(host);
  o.font = `600 100px ${family}`;
  const m = o.measureText(name);
  const sq = 100 * 0.36 + 100 * 0.08;
  const fs = (state.w * 0.98) / ((m.width + sq) / 100);
  const asc = (m.actualBoundingBoxAscent / 100) * fs;
  const desc = (Math.max(0, m.actualBoundingBoxDescent) / 100) * fs;
  state.h = Math.ceil(asc + desc + state.size * 4);
  onHeight?.(state.h);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(state.w * dpr);
  canvas.height = Math.round(state.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.cols = Math.ceil(state.w / state.size);
  state.rows = Math.ceil(state.h / state.size);
  off.width = state.cols;
  off.height = state.rows;
  const s = fs / state.size;
  o.font = `600 ${s}px ${family}`;
  o.textBaseline = "alphabetic";
  const x0 = (state.w - ((m.width + sq) / 100) * fs) / 2 / state.size;
  const base = (asc + state.size * 2) / state.size;
  o.fillStyle = "rgb(255,0,0)";
  o.fillText(name, x0, base);
  const q = s * 0.36;
  o.fillStyle = "rgb(0,255,0)";
  o.fillRect(x0 + (m.width / 100) * s + s * 0.07, base - q, q, q);
  const data = o.getImageData(0, 0, state.cols, state.rows).data;
  const count = state.cols * state.rows;
  if (state.cover.length !== count) {
    state.cover = new Float32Array(count);
    state.mark = new Float32Array(count);
  }
  for (let i = 0; i < count; i++) {
    state.cover[i] = (data[i * 4] ?? 0) / 255;
    state.mark[i] = (data[i * 4 + 1] ?? 0) / 255;
  }
  drawDither(state);
}

function pointerBoost(pointer: DitherState["pointer"], px: number, py: number): number {
  if (!pointer) return 0;
  const dx = px - pointer.x;
  const dy = py - pointer.y;
  const d2 = dx * dx + dy * dy;
  return d2 < 22500 ? (1 - Math.sqrt(d2) / 150) * pointer.k : 0;
}

function drawDither(state: DitherState) {
  const { ctx, size, cols, rows, cover, mark, colors, t, pointer, w, h } = state;
  ctx.clearRect(0, 0, w, h);
  const gap = size >= 5 ? 1 : 0;
  const box = size - gap;
  const tx = t * 0.18;
  const ty = -t * 0.05;
  let lastFill = "";
  let lastAlpha = -1;
  const setStyle = (fill: string, alpha: number) => {
    if (fill !== lastFill) {
      lastFill = fill;
      ctx.fillStyle = fill;
    }
    if (alpha !== lastAlpha) {
      lastAlpha = alpha;
      ctx.globalAlpha = alpha;
    }
  };
  for (let y = 0; y < rows; y++) {
    const py = y * size;
    const rowOff = y * cols;
    const by = (y & 3) << 2;
    const ny = y * 0.09 + ty;
    for (let x = 0; x < cols; x++) {
      const i = rowOff + x;
      const q = mark[i] ?? 0;
      if (q > 0.05) {
        setStyle(colors.fresh, 0.95);
        ctx.fillRect(x * size, py, box, box);
        continue;
      }
      const c = cover[i] ?? 0;
      if (c <= 0.02) continue;
      const th = bayer[by | (x & 3)] ?? 0;
      if (c < 0.5 && th > c) continue;
      const ox = fbm(x * 0.045 + tx, ny);
      const boost = pointerBoost(pointer, x * size, py);
      const light = th * 0.75 + (ox - boost * 0.45) * 0.25 < 0.22;
      setStyle(light ? colors.light : colors.fresh, light ? 0.34 : 0.94);
      ctx.fillRect(x * size, py, box, box);
    }
  }
  ctx.globalAlpha = 1;
}
export type DitherNameOptions = {
  name: string;
  block?: number;
  animate?: boolean;
  hover?: boolean;
  fresh?: string;
  light?: string;
  onHeight?: (height: number) => void;
};

const bayer = new Float32Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16));

function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function vnoise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number) {
  return vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;
}

export const ditherBlock = (w: number, block: number) => Math.max(2, Math.min(block, Math.round(w / 210)));

function initialDitherState(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  options: Pick<DitherNameOptions, "name" | "block" | "onHeight">,
): DitherState {
  const block = options.block ?? 6;
  const off = document.createElement("canvas");
  return {
    host,
    canvas,
    ctx,
    off,
    offCtx: off.getContext("2d", { willReadFrequently: true }),
    name: options.name,
    block,
    onHeight: options.onHeight,
    colors: { fresh: "", light: "" },
    size: block,
    w: 0,
    h: 0,
    cols: 0,
    rows: 0,
    cover: new Float32Array(0),
    mark: new Float32Array(0),
    t: 0,
    pointer: null,
  };
}

function readDitherColors(host: HTMLElement, fresh: string, light: string) {
  const cs = getComputedStyle(host);
  return { fresh: cs.getPropertyValue(fresh).trim(), light: cs.getPropertyValue(light).trim() };
}

function nextDitherPointer(
  e: PointerEvent,
  r: DOMRect,
  current: { x: number; y: number; k: number } | null,
): { next: { x: number; y: number; k: number } | null; changed: boolean } {
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  if (x < -60 || y < -60 || x > r.width + 60 || y > r.height + 60) {
    return { next: null, changed: current !== null };
  }
  return { next: { x, y, k: current?.k ?? 0 }, changed: true };
}

export function mountDitherName(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  {
    name,
    block = 6,
    animate = false,
    hover = false,
    fresh = "--brand",
    light = "--foreground",
    onHeight,
  }: DitherNameOptions,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const family = sansFamily(host);
  const reduced = reducedMotion();
  const moving = animate && !reduced;
  const touchy = hover && !reduced;
  let colors = readDitherColors(host, fresh, light);
  let t = 0,
    raf = 0,
    visible = false,
    last = 0;
  let pointer: { x: number; y: number; k: number } | null = null;
  let rect: DOMRect | undefined;
  const state = initialDitherState(host, canvas, ctx, { name, block, onHeight });
  const invalidateRect = () => {
    rect = undefined;
  };
  const layout = () => {
    rect = undefined;
    Object.assign(state, { colors, t, pointer });
    layoutDither(state);
  };
  const draw = () => {
    Object.assign(state, { colors, t, pointer });
    drawDither(state);
  };
  const frame = (now: number) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (moving) t += dt;
    if (pointer && pointer.k < 1) pointer.k = Math.min(1, pointer.k + dt * 4);
    draw();
    if (visible && !document.hidden && (moving || (pointer !== null && pointer.k < 1)))
      raf = requestAnimationFrame(frame);
  };
  const kick = () => {
    if (!raf && visible && !document.hidden) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };
  const onVisibility = () => {
    if (!document.hidden && visible && moving) kick();
  };
  const onMove = (e: PointerEvent) => {
    if (!visible || document.hidden) return;
    const r = rect ?? (rect = canvas.getBoundingClientRect());
    const hit = nextDitherPointer(e, r, pointer);
    pointer = hit.next;
    if (hit.changed) kick();
  };
  let alive = true;
  (document.fonts?.load ? document.fonts.load(`600 100px ${family}`) : Promise.resolve())
    .catch(() => {})
    .finally(() => alive && layout());
  const ro = new ResizeObserver(layout);
  ro.observe(host);
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible && moving) kick();
  });
  io.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("scroll", invalidateRect, { passive: true });
  const off = onThemeChange(() => {
    colors = readDitherColors(host, fresh, light);
    draw();
  });
  if (touchy) window.addEventListener("pointermove", onMove, { passive: true });
  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    off();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("scroll", invalidateRect);
    window.removeEventListener("pointermove", onMove);
  };
}
