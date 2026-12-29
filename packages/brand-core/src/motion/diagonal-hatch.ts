import { mountCanvas, onThemeChange, readColor, rgba, trackPointer, valueNoise } from "./canvas.ts";

export type HatchCorner = "top-right" | "bottom-right" | "bottom-left" | "top-left";

export type HatchOptions = {
  spacing?: number;
  angle?: number;
  from?: HatchCorner;
  reach?: number;
  bend?: number;
};

const corners: Record<HatchCorner, [number, number]> = {
  "top-right": [1, 0],
  "bottom-right": [1, 1],
  "bottom-left": [0, 1],
  "top-left": [0, 0],
};

type MaskSample = { mask: Float32Array; cols: number; rows: number; cell: number };

function sampleMask({ mask, cols: mcols, rows: mrows, cell }: MaskSample, x: number, y: number): number {
  const fx = Math.max(0, Math.min(mcols - 1.001, x / cell));
  const fy = Math.max(0, Math.min(mrows - 1.001, y / cell));
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  const u = fx - i;
  const v = fy - j;
  const a = mask[i + j * mcols] ?? 0;
  const b = mask[i + 1 + j * mcols] ?? 0;
  const c = mask[i + (j + 1) * mcols] ?? 0;
  const d = mask[i + 1 + (j + 1) * mcols] ?? 0;
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

type LineDrawArgs = {
  paths: Path2D[];
  bx: number;
  by: number;
  halfDiag: number;
  w: number;
  h: number;
  px: number;
  py: number;
  live: boolean;
};

function pointerWarp(
  x: number,
  y: number,
  ptr: { px: number; py: number; cutoff2: number; R2: number; bend: number },
): [number, number, number] {
  const vx = ptr.px - x;
  const vy = ptr.py - y;
  const d2 = vx * vx + vy * vy;
  if (d2 >= ptr.cutoff2) return [x, y, 0];
  const f = Math.exp(-d2 / ptr.R2);
  return [x + vx * f * ptr.bend, y + vy * f * ptr.bend, f];
}

function buildMask(
  w: number,
  h: number,
  mcell: number,
  corner: readonly [number, number],
  noise: (x: number, y: number, oct?: number) => number,
): MaskSample {
  const cols = Math.ceil(w / mcell) + 1;
  const rows = Math.ceil(h / mcell) + 1;
  const mask = new Float32Array(cols * rows);
  const diag = Math.hypot(w, h);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = i * mcell;
      const y = j * mcell;
      const r = Math.hypot(x - corner[0] * w, y - corner[1] * h) / (diag * 0.95);
      const g = r < 0.45 ? 1 - r * 0.55 : Math.max(0, 0.75 * (1 - (r - 0.45) / 0.55));
      mask[i + j * cols] = Math.max(0, Math.min(1, (g + noise(x * 0.012, y * 0.012, 4) - 0.62) * 2.4));
    }
  }
  return { mask, cols, rows, cell: mcell };
}

export function mountDiagonalHatch(
  canvas: HTMLCanvasElement,
  { spacing = 8, angle = -38, from = "bottom-right", reach = 170, bend = 0.34 }: HatchOptions = {},
) {
  const host = canvas.parentElement;
  if (!host) return () => {};
  const buckets = 7;
  const computeBucketStyles = () => {
    const ink = readColor(host, "var(--mark-square)");
    return Array.from({ length: buckets }, (_, b) => rgba(ink, (b / (buckets - 1)) * 0.78));
  };
  let bucketStyles = computeBucketStyles();
  const noise = valueNoise(11);
  const corner = corners[from];
  const a = ((angle - 90) * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const nx = -uy;
  const ny = ux;
  const step = 7;
  const mcell = 8;
  const R2 = reach * reach;
  const cutoff2 = R2 * 6;
  let maskState: MaskSample = { mask: new Float32Array(0), cols: 0, rows: 0, cell: mcell };
  const ptr = trackPointer(canvas, () => m?.still && m.redraw());

  const strokeLine = ({ paths, bx, by, halfDiag, w, h, px, py, live }: LineDrawArgs) => {
    let prev = -1;
    const warpCfg = { px, py, cutoff2, R2, bend };
    for (let s = -halfDiag; s <= halfDiag; s += step) {
      let x = bx + ux * s;
      let y = by + uy * s;
      if (x < -20 || y < -20 || x > w + 20 || y > h + 20) {
        prev = -1;
        continue;
      }
      let lift = 0;
      if (live) [x, y, lift] = pointerWarp(x, y, warpCfg);
      const b = Math.min(buckets - 1, Math.floor(Math.min(1, sampleMask(maskState, x, y) + lift * 0.9) * buckets));
      if (prev > 0) paths[prev]?.lineTo(x, y);
      if (b > 0 && prev !== b) paths[b]?.moveTo(x, y);
      prev = b;
    }
  };

  const m = mountCanvas(canvas, {
    animate: true,
    setup: ({ w, h }) => {
      maskState = buildMask(w, h, mcell, corner, noise);
    },
    draw: ({ ctx, w, h, t, dt }) => {
      ptr.step(dt, w, h, t, { ghost: true, ease: 5 });
      const { x: px, y: py, live } = ptr.p;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1.5;
      ctx.lineCap = "butt";
      const paths = Array.from({ length: buckets }, () => new Path2D());
      const halfDiag = Math.hypot(w, h) * 0.5;
      const cx = w * 0.5;
      const cy = h * 0.5;
      for (let o = -halfDiag; o <= halfDiag; o += spacing) {
        strokeLine({ paths, bx: cx + nx * o, by: cy + ny * o, halfDiag, w, h, px, py, live });
      }
      for (let b = 1; b < buckets; b++) {
        const path = paths[b];
        if (!path) continue;
        ctx.strokeStyle = bucketStyles[b] ?? "";
        ctx.stroke(path);
      }
    },
  });
  const off = onThemeChange(() => {
    bucketStyles = computeBucketStyles();
    if (m?.still) m.redraw();
  });
  return () => {
    off();
    m?.destroy();
    ptr.destroy();
  };
}
