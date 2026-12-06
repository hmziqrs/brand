import { mix, mountCanvas, onThemeChange, readColor, rgba, trackPointer, type RGB } from "@hmziq/brand-core/motion/canvas";

export type RingBlocksOptions = { seed?: string; size?: number; rings?: number; accent?: number };

type Ring = { r: number; from: number; span: number; accent: boolean };

const TAU = Math.PI * 2;
const first = 4;
const spacing = 1.55;
const rest = 11;
const lift = 26;
const rise = 15;

function readDeep(host: Element): RGB {
  const light = document.createElement("span");
  light.style.color = "var(--orange-ink)";
  light.style.display = "none";
  host.appendChild(light);
  const deep = readColor(light, "var(--orange-ink)");
  light.remove();
  return deep;
}

function smooth(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hash(text: string) {
  let h = 2166136261;
  for (const c of text) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type RingState = {
  canvas: HTMLCanvasElement;
  host: HTMLElement;
  rings: Ring[];
  count: number;
  size: number;
  outer: number;
  span: number;
  mid: number;
  height: Float32Array;
  colors: { bg: RGB; fg: RGB; ox: RGB; deep: RGB };
  ptr: ReturnType<typeof trackPointer>;
  clicks: { x: number; y: number; t: number }[];
  clock: number;
};

type RingFrame = {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  t: number;
  dt: number;
  px: number;
  py: number;
  turn: number;
  wave: number;
  reach: number;
  lift: number;
  rise: number;
  hw: number;
  hh: number;
  k: number;
  bg: RGB;
  fg: RGB;
  ox: RGB;
};

type RingCell = { i: number; j: number; sx: number; sy: number; d: number; ring: number };

function readColors(state: RingState) {
  state.colors = {
    bg: readColor(state.host, "var(--background)"),
    fg: readColor(state.host, "var(--foreground)"),
    ox: readColor(state.host, "var(--orange)"),
    deep: readDeep(state.host),
  };
}

function ringAt(state: RingState, i: number, j: number) {
  const d = Math.hypot(i - state.mid, j - state.mid);
  const k = Math.round((d - first) / spacing);
  if (k < 0 || k >= state.count || Math.abs(d - state.rings[k].r) > 0.55) return { d, k: -1 };
  return { d, k };
}

function solid(ring: Ring, angle: number, turn: number) {
  const from = ring.from + turn;
  const into = (((angle - from) % TAU) + TAU) % TAU;
  if (into < ring.span) return 0;
  const edge = Math.min(into - ring.span, TAU - into) * ring.r;
  return smooth(0, 1.6, edge);
}

function shockAt(clicks: RingState["clicks"], t: number, sx: number, sy: number, liftAmount: number) {
  let shock = 0;
  for (const click of clicks) {
    const age = t - click.t;
    const dist = Math.hypot(sx - click.x, (sy - click.y) * 2);
    shock += Math.exp(-((dist - age * 240) ** 2) / 1600) * (1 - age / 3) ** 2;
  }
  return shock * liftAmount * 1.2;
}

function paintCell(state: RingState, frame: RingFrame, cell: RingCell) {
  const { ctx, hw, hh, k, px, py, turn, wave, reach, lift: liftAmount, rise: riseAmount, fg, ox } = frame;
  const { sx, sy, d, ring, i, j } = cell;
  const dx = sx - px;
  const dy = (sy - py) * 1.4;
  const near = state.ptr.p.inside ? Math.exp(-(dx * dx + dy * dy) / reach) : 0;
  const arc = ring >= 0 ? state.rings[ring] : null;
  const body = arc ? solid(arc, Math.atan2(j - state.mid, i - state.mid), arc.accent ? turn : 0) : 0;
  const pulse = arc && !arc.accent ? Math.exp(-((wave - 0.6 - ring * 0.22) ** 2) / 0.06) : 0;
  const shock = shockAt(state.clicks, frame.t, sx, sy, liftAmount);
  const target = shock + body * (arc?.accent ? riseAmount * 0.75 : riseAmount * 0.45) + pulse * body * riseAmount * 0.6 + near * liftAmount * (0.35 + body);
  const q = i + j * state.span;
  state.height[q] += (target - state.height[q]) * k;
  const z = state.height[q];
  const fade = 1 - smooth(state.outer - 2.5, state.outer, d);
  const y = sy - z;
  const hot = arc?.accent ? body : 0;
  const lit = Math.min(1, pulse * body + shock * 0.6);
  if (z > 0.5) {
    drawSide(ctx, { sx, sy, hw, hh, z, side: -1, fill: rgba(mix(ringLeft(frame), state.colors.deep, hot), 1) });
    drawSide(ctx, { sx, sy, hw, hh, z, side: 1, fill: rgba(mix(ringRight(frame), mix(state.colors.deep, frame.bg, 0.35), hot), 1) });
  }
  const solidness = Math.min(1, z / (riseAmount * 0.4));
  const top = mix(mix(floorTop(frame), ringTop(frame), solidness), fg, lit * 0.35);
  ctx.beginPath();
  ctx.moveTo(sx, y - hh);
  ctx.lineTo(sx + hw, y);
  ctx.lineTo(sx, y + hh);
  ctx.lineTo(sx - hw, y);
  ctx.closePath();
  ctx.globalAlpha = Math.max(fade, solidness);
  ctx.fillStyle = rgba(mix(top, ox, hot), 1);
  ctx.fill();
  ctx.strokeStyle = rgba(fg, 0.07 + 0.15 * solidness);
  ctx.lineWidth = 0.75;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function floorTop(frame: RingFrame): RGB {
  return mix(frame.bg, frame.fg, 0.05);
}

function ringTop(frame: RingFrame): RGB {
  return mix(frame.bg, frame.fg, 0.2);
}

function ringLeft(frame: RingFrame): RGB {
  return mix(frame.bg, frame.fg, 0.1);
}

function ringRight(frame: RingFrame): RGB {
  return mix(frame.bg, frame.fg, 0.05);
}

function drawSide(ctx: CanvasRenderingContext2D, { sx, sy, hw, hh, z, side, fill }: { sx: number; sy: number; hw: number; hh: number; z: number; side: -1 | 1; fill: string }) {
  const y = sy - z;
  ctx.beginPath();
  ctx.moveTo(sx + side * hw, y);
  ctx.lineTo(sx, y + hh);
  ctx.lineTo(sx, y + hh + z);
  ctx.lineTo(sx + side * hw, y + z);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawRings(state: RingState, frame: RingFrame) {
  const { ctx, w, h, t, dt } = frame;
  state.ptr.step(dt, w, h, t, { ghost: false, ease: 6 });
  state.clock = t;
  while (state.clicks.length && t - state.clicks[0].t > 3) state.clicks.shift();
  frame.px = state.ptr.p.x;
  frame.py = state.ptr.p.y;
  ctx.clearRect(0, 0, w, h);
  for (let s = 0; s < state.span * 2 - 1; s++)
    for (let i = Math.max(0, s - state.span + 1); i <= Math.min(s, state.span - 1); i++) {
      const j = s - i;
      const { d, k: ring } = ringAt(state, i, j);
      if (d > state.outer) continue;
      const sx = (w >= 1024 ? w * 0.75 : w * 0.5) + (i - j) * frame.hw;
      const sy = (w >= 1024 ? h * 0.52 : h * 0.74) + (i + j - 2 * state.mid) * frame.hh;
      paintCell(state, frame, { i, j, sx, sy, d, ring });
    }
}

export function mountRingBlocks(canvas: HTMLCanvasElement, { seed = "hmziq", size = 12, rings: count = 7, accent = 2 }: RingBlocksOptions = {}) {
  const host = canvas.parentElement;
  if (!host) return () => {};
  const random = rng(hash(seed));
  const rings: Ring[] = Array.from({ length: count }, (_, k) => {
    const isAccent = k === accent;
    const span = TAU * (isAccent ? 0.52 : 0.06 + random() * 0.3);
    return { r: first + k * spacing, from: random() * TAU, span, accent: isAccent };
  });
  const outer = first + (count - 1) * spacing + 2.5;
  const span = Math.ceil(outer) * 2 + 1;
  const mid = (span - 1) / 2;
  const state: RingState = {
    canvas,
    host,
    rings,
    count,
    size,
    outer,
    span,
    mid,
    height: new Float32Array(span * span),
    colors: { bg: [0, 0, 0], fg: [0, 0, 0], ox: [0, 0, 0], deep: [0, 0, 0] },
    ptr: trackPointer(canvas, () => m?.still && m.redraw()),
    clicks: [],
    clock: 0,
  };
  readColors(state);

  const m = mountCanvas(canvas, {
    animate: true,
    draw: ({ ctx, w, h, t, dt }) => {
      const colors = state.colors;
      drawRings(state, { ctx, w, h, t, dt, px: state.ptr.p.x, py: state.ptr.p.y, turn: (t / 60) * TAU, wave: t % rest, reach: 110 * 110, lift, rise, hw: size, hh: size / 2, k: dt ? 1 - Math.exp(-dt * 7) : 1, bg: colors.bg, fg: colors.fg, ox: colors.ox });
    },
  });

  const press = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    if (m?.still || x < 0 || y < 0 || x > box.width || y > box.height) return;
    state.clicks.push({ x, y, t: state.clock });
    if (state.clicks.length > 4) state.clicks.shift();
  };
  addEventListener("pointerdown", press);

  const off = onThemeChange(() => {
    readColors(state);
    if (m?.still) m.redraw();
  });

  return () => {
    removeEventListener("pointerdown", press);
    off();
    m?.destroy();
    state.ptr.destroy();
  };
}