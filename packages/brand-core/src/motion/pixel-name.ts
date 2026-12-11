import { bayer8, mountCanvas, onThemeChange, readColor, rgba, sansFamily, trackPointer, type RGB } from "./canvas.ts";

export type PixelNameOptions = {
  text: string;
  look?: "dots" | "glyphs";
  pitch?: number;
  min?: number;
  cols?: number;
  reach?: number;
};

const glyphs = ["■", "□", "▪", "○", "◎", "●"];

export const pixelPitch = (w: number, pitch: number, min: number, cols: number) =>
  Math.max(min, Math.min(pitch, Math.round(w / cols)));

type PixelState = {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  text: string;
  look: "dots" | "glyphs";
  pitch: number;
  min: number;
  cols: number;
  reach: number;
  mask: Uint8Array;
  mark: Uint8Array;
  nx: number;
  ny: number;
  p: number;
};

type Cell = {
  i: number;
  j: number;
  cx: number;
  cy: number;
  on: boolean;
  heat: boolean;
  f: number;
  ink: string;
  hot: string;
  ox: RGB;
  fg: RGB;
  p: number;
};

function buildMask(state: PixelState, w: number, h: number) {
  state.p = pixelPitch(w, state.pitch, state.min, state.cols);
  state.nx = Math.ceil(w / state.p);
  state.ny = Math.ceil(h / state.p);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  if (!x) return;
  const face = sansFamily(state.host);
  let size = h * 1.25;
  x.font = `600 ${size}px ${face}`;
  size = Math.min(size, (size * w * 0.97) / (x.measureText(state.text).width + size * 0.43));
  x.font = `600 ${size}px ${face}`;
  const mt = x.measureText(state.text);
  const sq = size * 0.36;
  const left = (w - (mt.width + size * 0.07 + sq)) / 2;
  const base = h * 0.5 + mt.actualBoundingBoxAscent * 0.5 - mt.actualBoundingBoxDescent * 0.2;
  x.fillStyle = "red";
  x.fillText(state.text, left, base);
  x.fillStyle = "blue";
  x.fillRect(left + mt.width + size * 0.07, base - sq, sq, sq);
  const d = x.getImageData(0, 0, w, h).data;
  state.mask = new Uint8Array(state.nx * state.ny);
  state.mark = new Uint8Array(state.nx * state.ny);
  for (let j = 0; j < state.ny; j++)
    for (let i = 0; i < state.nx; i++) {
      const o =
        (Math.min(h - 1, Math.round(j * state.p + state.p / 2)) * w +
          Math.min(w - 1, Math.round(i * state.p + state.p / 2))) *
        4;
      const k = i + j * state.nx;
      const r = d[o] ?? 0;
      const b = d[o + 2] ?? 0;
      state.mask[k] = Math.max(r, b) > 127 ? 1 : 0;
      state.mark[k] = b > r ? 1 : 0;
    }
}

function drawCell(ctx: CanvasRenderingContext2D, state: PixelState, cell: Cell) {
  const { i, j, cx, cy, on, heat, f, ink, hot, ox, fg, p } = cell;
  if (state.look === "dots") {
    ctx.beginPath();
    if (on) {
      ctx.fillStyle = heat ? hot : ink;
      ctx.arc(cx, cy, p * 0.36 * (1 + f * 0.45), 0, Math.PI * 2);
    } else {
      ctx.fillStyle = rgba(heat ? ox : fg, 0.1 + f * 0.45);
      ctx.arc(cx, cy, p * 0.13 * (1 + f * 0.8), 0, Math.PI * 2);
    }
    ctx.fill();
    return;
  }
  if (on) {
    ctx.fillStyle = heat ? hot : ink;
    ctx.fillText(
      state.mark[i + j * state.nx] === 1 || f > 0.35 ? "■" : (glyphs[(i * 7 + j * 13) % glyphs.length] ?? "■"),
      cx,
      cy,
    );
    return;
  }
  if ((i + j) % 4 !== 0) return;
  ctx.fillStyle = rgba(heat ? ox : fg, 0.08 + f * 0.3);
  ctx.fillText("·", cx, cy);
}

type PixelFrame = {
  t: number;
  dt: number;
  ptr: ReturnType<typeof trackPointer> | undefined;
  ink: string;
  hot: string;
  ox: RGB;
  fg: RGB;
};

function displaced(state: PixelState, i: number, j: number, live: boolean, point: { x: number; y: number }) {
  const { x: px, y: py } = point;
  let cx = i * state.p + state.p / 2;
  let cy = j * state.p + state.p / 2;
  if (!live) return { cx, cy, f: 0 };
  const vx = cx - px;
  const vy = cy - py;
  const d2 = vx * vx + vy * vy;
  const f = Math.exp(-d2 / (state.reach * state.reach));
  if (state.look === "glyphs" && state.mask[i + j * state.nx] === 1 && f > 0.01) {
    const d = Math.sqrt(d2) || 1;
    cx += (vx / d) * f * (state.reach * 0.55);
    cy += (vy / d) * f * (state.reach * 0.55);
  }
  return { cx, cy, f };
}

function drawFrame(
  state: PixelState,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  { t, dt, ptr, ink, hot, ox, fg }: PixelFrame,
) {
  ptr?.step(dt, w, h, t, { ghost: false, ease: 9 });
  const q = ptr?.p;
  const live = Boolean(q && (q.inside || !dt));
  const px = q?.x ?? -1e4;
  const py = q?.y ?? -1e4;
  ctx.clearRect(0, 0, w, h);
  if (state.look === "glyphs") {
    ctx.font = `${Math.round(state.p * 0.95)}px "JetBrains Mono Variable", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
  }
  for (let j = 0; j < state.ny; j++)
    for (let i = 0; i < state.nx; i++) {
      const k = i + j * state.nx;
      const on = state.mask[k] === 1;
      const { cx, cy, f } = displaced(state, i, j, live, { x: px, y: py });
      const heat = state.mark[k] === 1 || f * 1.6 > bayer8(i, j);
      drawCell(ctx, state, { i, j, cx, cy, on, heat, f, ink, hot, ox, fg, p: state.p });
    }
}

export function mountPixelName(
  canvas: HTMLCanvasElement,
  { text, look = "dots", pitch = 9, min = 5, cols = 140, reach = 120 }: PixelNameOptions,
) {
  const host = canvas.parentElement;
  if (!host) return () => {};
  const state: PixelState = {
    host,
    canvas,
    text,
    look,
    pitch,
    min,
    cols,
    reach,
    mask: new Uint8Array(0),
    mark: new Uint8Array(0),
    nx: 0,
    ny: 0,
    p: pitch,
  };
  let m: ReturnType<typeof mountCanvas> | undefined;
  let ptr: ReturnType<typeof trackPointer> | undefined;
  let off = () => {};
  let dead = false;
  const faces = [document.fonts.load(`600 16px ${sansFamily(host)}`, text)];
  if (look === "glyphs") faces.push(document.fonts.load('16px "JetBrains Mono Variable"', [...glyphs, "·"].join("")));

  const start = () => {
    if (dead) return;
    let fg: RGB = [0, 0, 0];
    let ox: RGB = [0, 0, 0];
    let ink = "";
    let hot = "";
    const read = () => {
      fg = readColor(host, "var(--foreground)");
      ox = readColor(host, "var(--mark-square)");
      ink = rgba(fg, 1);
      hot = rgba(ox, 1);
    };
    read();
    ptr = trackPointer(canvas, () => {
      if (!m?.still) return;
      ptr?.snap();
      m.redraw();
    });
    m = mountCanvas(canvas, {
      animate: true,
      setup: ({ w, h }) => buildMask(state, w, h),
      draw: ({ ctx, w, h, t, dt }) => drawFrame(state, ctx, w, h, { t, dt, ptr, ink, hot, ox, fg }),
    });
    off = onThemeChange(() => {
      read();
      if (m?.still) m.redraw();
    });
  };

  void Promise.all(faces)
    .catch(() => [])
    .then(() => document.fonts.ready)
    .then(start);

  return () => {
    dead = true;
    off();
    m?.destroy();
    ptr?.destroy();
  };
}
