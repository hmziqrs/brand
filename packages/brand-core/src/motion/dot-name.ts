import { onThemeChange, reducedMotion } from "./canvas.ts";

const G: Record<string, string[]> = {
  a: ["", "", ".###.", "....#", ".####", "#...#", ".####"],
  b: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "####."],
  c: ["", "", ".####", "#....", "#....", "#....", ".####"],
  d: ["....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"],
  e: ["", "", ".###.", "#...#", "#####", "#....", ".###."],
  f: ["..##", ".#..", "####", ".#..", ".#..", ".#..", ".#.."],
  g: ["", "", ".####", "#...#", "#...#", "#...#", ".####", "....#", ".###."],
  h: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "#...#"],
  i: [".#.", "...", "##.", ".#.", ".#.", ".#.", "###"],
  j: ["..#", "...", ".##", "..#", "..#", "..#", "..#", "..#", "##."],
  k: ["#...", "#...", "#..#", "#.#.", "##..", "#.#.", "#..#"],
  l: ["##.", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
  m: ["", "", "##.#.", "#.#.#", "#.#.#", "#.#.#", "#.#.#"],
  n: ["", "", "####.", "#...#", "#...#", "#...#", "#...#"],
  o: ["", "", ".###.", "#...#", "#...#", "#...#", ".###."],
  p: ["", "", "####.", "#...#", "#...#", "#...#", "####.", "#....", "#...."],
  q: ["", "", ".####", "#...#", "#...#", "#...#", ".####", "....#", "....#"],
  r: ["", "", "#.##", "##..", "#...", "#...", "#..."],
  s: ["", "", ".####", "#....", ".###.", "....#", "####."],
  t: [".#..", ".#..", "####", ".#..", ".#..", ".#..", "..##"],
  u: ["", "", "#...#", "#...#", "#...#", "#...#", ".####"],
  v: ["", "", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  w: ["", "", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  x: ["", "", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  y: ["", "", "#...#", "#...#", "#...#", "#...#", ".####", "....#", ".###."],
  z: ["", "", "#####", "...#.", "..#..", ".#...", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": [".#.", "##.", ".#.", ".#.", ".#.", ".#.", "###"],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "####.", "#...#", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  "-": ["", "", "", "", "###", "", ""],
  ".": ["", "", "", "", "", "", "#"],
  ">": ["", "#..", ".#.", "..#", ".#.", "#..", ""],
  _: ["", "", "", "", "", "", "", "", "####"],
  " ": ["..", "", "", "", "", "", ""],
  "■": ["", "", "", "####", "####", "####", "####"],
};

export type DotCell = { x: number; y: number; mark: boolean };
export type DotLayout = { cols: number; rows: number; cells: DotCell[] };

const GLYPH_ROWS = 9;
const PAD = 1;
const TAU = Math.PI * 2;
const RAD = 4.5;
const RAD2 = RAD * RAD;

export function layoutWord(word: string, gap = 1): DotLayout {
  const chars = [...word.toLowerCase()];
  const cells: DotCell[] = [];
  let x = 0;
  chars.forEach((ch, n) => {
    const glyph = G[ch] ?? G[" "] ?? [];
    const width = Math.max(...glyph.map((r) => r.length));
    glyph.forEach((row, y) => {
      [...row].forEach((c, dx) => {
        if (c === "#") cells.push({ x: x + dx, y, mark: ch === "■" });
      });
    });
    x += width + (n < chars.length - 1 ? gap : 0);
  });
  return { cols: x, rows: GLYPH_ROWS, cells };
}

export function dotNameGrid(word: string) {
  const layout = layoutWord(word);
  return { cols: layout.cols + PAD * 2, rows: layout.rows + PAD * 2 };
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function hash(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

type Dot = { hx: number; hy: number; sx: number; sy: number; t0: number; ox: number; oy: number; glow: number };

type DotDraw = {
  ctx: CanvasRenderingContext2D;
  canvas: HTMLCanvasElement;
  dots: Dot[];
  end: number;
  reduced: boolean;
  start: number;
  px: number;
  py: number;
  cell: number;
  ink: string;
  accent: string;
};

const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);

function updateDotPhysics(d: Dot, reduced: boolean, px: number, py: number): boolean {
  let tx = 0;
  let ty = 0;
  let tg = 0;
  if (!reduced) {
    const dx = d.hx + 0.5 - px;
    const dy = d.hy + 0.5 - py;
    const d2 = dx * dx + dy * dy;
    if (d2 < RAD2) {
      const dist = Math.sqrt(d2);
      const f = (1 - dist / RAD) ** 2;
      const scale = (f * 0.7) / (dist || 1);
      tx = dx * scale;
      ty = dy * scale;
      tg = f;
    }
  }
  d.ox += (tx - d.ox) * 0.18;
  d.oy += (ty - d.oy) * 0.18;
  d.glow += (tg - d.glow) * 0.18;
  return Math.abs(tx - d.ox) + Math.abs(ty - d.oy) + Math.abs(tg - d.glow) > 0.004;
}

function drawSpecialDots(
  ctx: CanvasRenderingContext2D,
  special: readonly number[],
  baseRadius: number,
  ink: string,
  accent: string,
): void {
  for (let i = 0; i < special.length; i += 5) {
    const cx = special[i] ?? 0;
    const cy = special[i + 1] ?? 0;
    const r = special[i + 2] ?? baseRadius;
    const a = special[i + 3] ?? 1;
    const glow = special[i + 4] ?? 0;
    ctx.globalAlpha = a;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
    if (glow > 0.02) {
      ctx.globalAlpha = a * Math.min(1, glow * 1.4);
      ctx.fillStyle = accent;
      ctx.fill();
    }
  }
}

function dotFlight(d: Dot, t: number): [x: number, y: number, a: number] {
  const lt = t - d.t0;
  if (lt >= 900) return [d.hx, d.hy, 1];
  if (lt < 0) return [d.sx, d.sy, 0];
  const k = easeOut(lt / 900);
  const a = k < 0.85 ? (Math.random() < 0.25 ? 0.25 : 0.55 + k * 0.4) : 1;
  return [d.sx + (d.hx - d.sx) * k, d.sy + (d.hy - d.sy) * k, a];
}

function drawDots(state: DotDraw, now: number): boolean {
  const { ctx, canvas, dots, end, reduced, start, px, py, cell, ink, accent } = state;
  const t = start < 0 ? (reduced ? end : 0) : now - start;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  let busy = t < end;
  const special: number[] = [];
  const baseRadius = cell * 0.36;
  const canBatch = typeof ctx.moveTo === "function";
  ctx.globalAlpha = 1;
  ctx.fillStyle = ink;
  if (canBatch) ctx.beginPath();
  for (const d of dots) {
    if (updateDotPhysics(d, reduced, px, py)) busy = true;
    const [x, y, a] = dotFlight(d, t);
    if (a <= 0) continue;
    const cx = (x + d.ox + 0.5) * cell;
    const cy = (y + d.oy + 0.5) * cell;
    const r = baseRadius * (1 + d.glow * 0.25);
    if (canBatch && a === 1 && d.glow <= 0.02) {
      ctx.moveTo(cx + r, cy);
      ctx.arc(cx, cy, r, 0, TAU);
    } else {
      special.push(cx, cy, r, a, d.glow);
    }
  }
  if (canBatch) ctx.fill();
  drawSpecialDots(ctx, special, baseRadius, ink, accent);
  ctx.globalAlpha = 1;
  return busy;
}
export type DotNameOptions = {
  word: string;
  ink: Element;
  accent: Element;
};

function buildDots(word: string) {
  const layout = layoutWord(word);
  const C = layout.cols + PAD * 2;
  const R = layout.rows + PAD * 2;
  const random = rng(hash(word));
  const FLY = 900;
  const dots = layout.cells.map((cell) => {
    const hx = cell.x + PAD;
    const hy = cell.y + PAD;
    return {
      hx,
      hy,
      sx: hx + (random() - 0.5) * C * 0.9,
      sy: hy + (random() - 0.5) * R * 2.4,
      t0: (cell.x / Math.max(1, layout.cols)) * 700 + random() * 500,
      ox: 0,
      oy: 0,
      glow: 0,
    };
  });
  const end = (dots.length ? Math.max(...dots.map((d) => d.t0)) : 0) + FLY + 100;
  return { C, R, dots, end };
}

export function mountDotName(canvas: HTMLCanvasElement, { word, ink: inkEl, accent: accentEl }: DotNameOptions) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const { C, R, dots, end } = buildDots(word);

  let ink = "";
  let accent = "";
  const readColors = () => {
    ink = getComputedStyle(inkEl).color;
    accent = getComputedStyle(accentEl).color;
  };
  readColors();

  const reduced = reducedMotion();
  let start = -1;
  let raf = 0;
  let cell = 1;
  let px = -1e5;
  let py = -1e5;
  let visible = true;
  let rect: DOMRect | undefined;
  const invalidateRect = () => {
    rect = undefined;
  };

  const size = () => {
    invalidateRect();
    const w = canvas.clientWidth;
    if (!w) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(((w * R) / C) * dpr);
    cell = canvas.width / C;
  };

  const state: DotDraw = { ctx, canvas, dots, end, reduced, start, px, py, cell, ink, accent };
  const draw = (now: number) => {
    Object.assign(state, { start, px, py, cell, ink, accent });
    return drawDots(state, now);
  };
  const loop = (now: number) => {
    raf = 0;
    if (document.hidden || !visible) return;
    raf = draw(now) ? requestAnimationFrame(loop) : 0;
  };
  const kick = () => {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop);
  };
  const onVisibility = () => {
    if (!document.hidden && visible && start >= 0) kick();
  };

  size();
  draw(performance.now());

  const ro = new ResizeObserver(() => {
    size();
    draw(performance.now());
  });
  ro.observe(canvas);
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible && start < 0 && !reduced) {
      start = performance.now();
      kick();
    } else if (visible && start >= 0) {
      kick();
    }
  });
  io.observe(canvas);

  const zone = canvas.closest("[data-pointer-host]") ?? canvas.closest("section") ?? canvas;
  const move = (e: Event) => {
    if (!visible || document.hidden) return;
    const r = rect ?? (rect = canvas.getBoundingClientRect());
    if (!r.width || !r.height) return;
    px = (((e as PointerEvent).clientX - r.left) / r.width) * C;
    py = (((e as PointerEvent).clientY - r.top) / r.height) * R;
    kick();
  };
  const leave = () => {
    px = py = -1e5;
    kick();
  };
  if (!reduced) {
    zone.addEventListener("pointerenter", invalidateRect, { passive: true });
    zone.addEventListener("pointermove", move, { passive: true });
    zone.addEventListener("pointerleave", leave, { passive: true });
  }
  window.addEventListener("scroll", invalidateRect, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  const off = onThemeChange(() => {
    readColors();
    draw(performance.now());
  });
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    off();
    window.removeEventListener("scroll", invalidateRect);
    document.removeEventListener("visibilitychange", onVisibility);
    zone.removeEventListener("pointerenter", invalidateRect);
    zone.removeEventListener("pointermove", move);
    zone.removeEventListener("pointerleave", leave);
  };
}
