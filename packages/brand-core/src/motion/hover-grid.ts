export type HoverGridOptions = {
  cell?: number;
  radius?: number;
  gap?: number;
  fresh?: string;
  stain?: string;
  line?: string;
  mode?: "paint" | "reveal";
  ambient?: boolean;
  lines?: boolean;
  seed?: number;
  veil?: number;
};

export const hoverGridMasks = {
  none: undefined,
  radial: "radial-gradient(ellipse 75% 70% at 50% 45%, black 35%, transparent 100%)",
  bottom: "linear-gradient(to bottom, black 55%, transparent)",
  edges: "linear-gradient(to bottom, transparent, black 12%, black 82%, transparent)",
} as const;

function rng(s: number) {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type HoverState = {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  size: number;
  reach: number;
  inset: number;
  reveal: boolean;
  cover: number;
  random: () => number;
  reduced: boolean;
  ambient: boolean;
  lines: boolean;
  fresh: string;
  stain: string;
  line: string;
  w: number;
  h: number;
  cols: number;
  rows: number;
  heat: Float32Array;
  rust: Float32Array;
  noise: Float32Array;
  colors: { fresh: string; stain: string; line: string; bg: string };
  visible: boolean;
  last: number;
  idle: number;
  pointer: { x: number; y: number } | null;
  raf: number;
};

function readHoverColors(state: HoverState) {
  const cs = getComputedStyle(state.host);
  const value = (name: string) => cs.getPropertyValue(name).trim() || "currentColor";
  state.colors = {
    fresh: value(state.fresh),
    stain: value(state.stain),
    line: value(state.line),
    bg: value("--background"),
  };
}

const at = (arr: Float32Array, i: number): number => arr[i] ?? 0;

function touch(state: HoverState, cx: number, cy: number, strength: number) {
  const r = Math.ceil(state.reach);
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const x = cx + dx;
      const y = cy + dy;
      if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) continue;
      const d = Math.hypot(dx, dy) / Math.max(state.reach, 0.5);
      if (d > 1) continue;
      const i = y * state.cols + x;
      state.heat[i] = Math.max(at(state.heat, i), strength * (1 - d * d * 0.7));
    }
  }
}

function seedPatches(state: HoverState, n: number) {
  for (let k = 0; k < n; k++) {
    touch(
      state,
      Math.floor(state.random() * state.cols),
      Math.floor(state.random() * state.rows),
      0.6 + state.random() * 0.4,
    );
  }
}

function decayRust(state: HoverState, dt: number): boolean {
  let active = false;
  for (let i = 0; i < state.rust.length; i++) {
    const rv = at(state.rust, i);
    if (rv <= 0) continue;
    const next = Math.max(0, rv - dt * 0.02);
    state.rust[i] = next;
    if (next > 0) active = true;
  }
  return active;
}

function stepHover(state: HoverState, dt: number): boolean {
  const n = state.heat.length;
  let active = false;
  for (let i = 0; i < n; i++) {
    const v = at(state.heat, i);
    if (v <= 0.001) continue;
    active = true;
    if (v > 0.45 && state.random() < dt * 2.2) {
      const x = i % state.cols;
      const y = (i / state.cols) | 0;
      const dir = (state.random() * 4) | 0;
      const nx = x + (dir === 0 ? 1 : dir === 1 ? -1 : 0);
      const ny = y + (dir === 2 ? 1 : dir === 3 ? -1 : 0);
      if (nx >= 0 && ny >= 0 && nx < state.cols && ny < state.rows) {
        const j = ny * state.cols + nx;
        state.heat[j] = Math.max(at(state.heat, j), v * (0.62 + at(state.noise, j) * 0.3));
      }
    }
    state.rust[i] = Math.max(at(state.rust, i), v * 0.7);
    state.heat[i] = Math.max(0, v - dt * (0.26 + at(state.noise, i) * 0.2));
  }
  return decayRust(state, dt) || active;
}

function drawHover(state: HoverState) {
  const { ctx, w, h, size, cols, rows, heat, rust, noise, colors, inset, reveal, cover, lines } = state;
  ctx.clearRect(0, 0, w, h);
  const ox = (w - cols * size) / 2;
  const oy = 0;
  if (reveal) {
    ctx.fillStyle = colors.bg;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const open = Math.min(0.62, at(heat, i) * 0.7 + at(rust, i) * 0.5);
        ctx.globalAlpha = cover * (1 - open);
        ctx.fillRect(ox + x * size, oy + y * size, size, size);
      }
    }
  }
  if (lines) {
    ctx.globalAlpha = reveal ? 0.14 : 0.075;
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= cols; x++) {
      ctx.moveTo(Math.round(ox + x * size) + 0.5, 0);
      ctx.lineTo(Math.round(ox + x * size) + 0.5, h);
    }
    for (let y = 0; y <= rows; y++) {
      ctx.moveTo(0, Math.round(oy + y * size) + 0.5);
      ctx.lineTo(w, Math.round(oy + y * size) + 0.5);
    }
    ctx.stroke();
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const px = ox + x * size;
      const py = oy + y * size;
      const r = at(rust, i);
      const v = at(heat, i);
      if (r > 0.02) {
        ctx.globalAlpha = r * (reveal ? 0.3 : 0.55) * (0.55 + at(noise, i) * 0.45);
        ctx.fillStyle = colors.stain;
        ctx.fillRect(px + inset, py + inset, size - inset * 2, size - inset * 2);
      }
      if (v > 0.02) {
        const shrink = inset + (1 - v) * size * 0.18;
        ctx.globalAlpha = Math.min(1, v * (reveal ? 0.55 : 0.95)) * (0.6 + at(noise, i) * 0.4);
        ctx.fillStyle = colors.fresh;
        ctx.fillRect(px + shrink, py + shrink, size - shrink * 2, size - shrink * 2);
      }
      if (v > 0.55) {
        const s = Math.max(1.5, size * 0.07);
        ctx.globalAlpha = (v - 0.55) * 1.6;
        ctx.fillStyle = colors.bg;
        const a = at(noise, i);
        ctx.fillRect(px + size * (0.2 + a * 0.4), py + size * (0.25 + (1 - a) * 0.35), s, s);
        ctx.fillRect(px + size * (0.6 - a * 0.25), py + size * (0.6 + a * 0.15), s * 0.8, s * 0.8);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function resizeHover(state: HoverState) {
  const box = state.host.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  state.w = Math.max(1, Math.round(box.width));
  state.h = Math.max(1, Math.round(box.height));
  state.canvas.width = Math.round(state.w * dpr);
  state.canvas.height = Math.round(state.h * dpr);
  state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const nc = Math.ceil(state.w / state.size);
  const nr = Math.ceil(state.h / state.size);
  if (nc !== state.cols || nr !== state.rows) {
    state.cols = nc;
    state.rows = nr;
    state.heat = new Float32Array(state.cols * state.rows);
    state.rust = new Float32Array(state.cols * state.rows);
    state.noise = new Float32Array(state.cols * state.rows);
    for (let i = 0; i < state.noise.length; i++) state.noise[i] = state.random();
    seedPatches(state, Math.max(5, Math.round((state.cols * state.rows) / 70)));
    for (let s = 0; s < 40; s++) stepHover(state, 0.05);
    seedPatches(state, Math.max(3, Math.round((state.cols * state.rows) / 160)));
    for (let s = 0; s < 8; s++) stepHover(state, 0.05);
  }
  drawHover(state);
}

function hoverFrame(state: HoverState, t: number) {
  state.raf = 0;
  const dt = state.last ? Math.min(0.05, (t - state.last) / 1000) : 0.016;
  state.last = t;
  if (state.ambient) {
    state.idle += dt;
    if (state.idle > 0.32) {
      state.idle = 0;
      touch(
        state,
        Math.floor(state.random() * state.cols),
        Math.floor(state.random() * state.rows),
        0.5 + state.random() * 0.35,
      );
    }
  }
  const active = stepHover(state, dt);
  drawHover(state);
  if (state.visible && !document.hidden && (state.ambient || active))
    state.raf = requestAnimationFrame((now) => hoverFrame(state, now));
}

function startHover(state: HoverState) {
  if (state.reduced || state.raf || !state.visible) return;
  state.last = 0;
  state.raf = requestAnimationFrame((now) => hoverFrame(state, now));
}

function moveHover(state: HoverState, e: PointerEvent) {
  if (!state.visible || document.hidden) return;
  const box = state.canvas.getBoundingClientRect();
  const x = e.clientX - box.left;
  const y = e.clientY - box.top;
  if (x < 0 || y < 0 || x > box.width || y > box.height) {
    state.pointer = null;
    return;
  }
  const ox = (box.width - state.cols * state.size) / 2;
  const cx = Math.floor((x - ox) / state.size);
  const cy = Math.floor(y / state.size);
  if (state.pointer) {
    const steps = Math.max(Math.abs(cx - state.pointer.x), Math.abs(cy - state.pointer.y));
    for (let s = 1; s <= steps; s++) {
      touch(
        state,
        Math.round(state.pointer.x + ((cx - state.pointer.x) * s) / steps),
        Math.round(state.pointer.y + ((cy - state.pointer.y) * s) / steps),
        1,
      );
    }
  } else touch(state, cx, cy, 1);
  state.pointer = { x: cx, y: cy };
  startHover(state);
}

export function mountHoverGrid(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  {
    cell = 36,
    radius = 1.6,
    gap = 2,
    fresh = "--brand",
    stain = "--teal",
    line = "--foreground",
    mode = "paint",
    ambient = true,
    lines = true,
    seed = 7,
    veil = 1,
  }: HoverGridOptions = {},
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const state: HoverState = {
    host,
    canvas,
    ctx,
    size: cell,
    reach: radius,
    inset: gap,
    reveal: mode === "reveal",
    cover: Math.max(0, Math.min(1, veil)),
    random: rng(seed),
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    ambient,
    lines,
    fresh,
    stain,
    line,
    w: 0,
    h: 0,
    cols: 0,
    rows: 0,
    heat: new Float32Array(0),
    rust: new Float32Array(0),
    noise: new Float32Array(0),
    colors: { fresh: "", stain: "", line: "", bg: "" },
    visible: true,
    last: 0,
    idle: 0,
    pointer: null,
    raf: 0,
  };
  const move = (event: PointerEvent) => moveHover(state, event);

  readHoverColors(state);
  const ro = new ResizeObserver(() => resizeHover(state));
  ro.observe(host);
  const io = new IntersectionObserver((entries) => {
    state.visible = entries.some((e) => e.isIntersecting);
    if (state.visible) startHover(state);
  });
  io.observe(host);
  const mo = new MutationObserver(() => {
    readHoverColors(state);
    drawHover(state);
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
  const onVis = () => {
    if (!document.hidden) startHover(state);
  };
  document.addEventListener("visibilitychange", onVis);
  if (!state.reduced) window.addEventListener("pointermove", move, { passive: true });
  resizeHover(state);
  startHover(state);

  return () => {
    cancelAnimationFrame(state.raf);
    ro.disconnect();
    io.disconnect();
    mo.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    window.removeEventListener("pointermove", move);
  };
}
