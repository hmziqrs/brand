import {
  mountCanvas,
  onThemeChange,
  readColor,
  reducedMotion,
  rgba,
  rng,
  valueNoise,
  type RGB,
} from "@hmziqrs/brand-core/motion/canvas";

export type Stage = 0 | 1 | 2 | 3;

export type Front = {
  x: number;
  y: number;
  r: number;
  rough: number;
};

export type RustOptions = {
  seed?: number;
  wash?: boolean;
  lags?: readonly [number, number];
  rings?: boolean;
  line?: boolean;
  front: (w: number, h: number) => Front;
};

const sideStep = 5;
const grainCount = 520;
const ringGap = 34;
const ringCount = 3;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const ease = (t: number) => 1 - (1 - clamp01(t)) ** 3;

export function scrollProgress(el: HTMLElement): number {
  const box = el.getBoundingClientRect();
  const travel = box.height - innerHeight;
  if (travel <= 0) return clamp01(-box.top / Math.max(1, box.height));
  return clamp01(-box.top / travel);
}

export function farthest(x: number, y: number, w: number, h: number): number {
  return Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y));
}

function edgeNoise(seed: number) {
  const noise = valueNoise(seed);
  return (angle: number, r: number, smooth: boolean) => {
    const k = 1.6 + Math.min(4, r / 260);
    const big = noise(Math.cos(angle) * k + 9, Math.sin(angle) * k + 9, smooth ? 1 : 3) - 0.5;
    if (smooth) return big * 0.9;
    const fine = noise(Math.cos(angle) * k * 7 + 31, Math.sin(angle) * k * 7 + 31, 2) - 0.5;
    return big * 0.9 + fine * 0.22;
  };
}

class Rust {
  private readonly host: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly opts: RustOptions;
  private readonly bend: (angle: number, r: number, smooth: boolean) => number;
  private readonly grain: { a: number; d: number; s: number }[];
  private readonly parts: HTMLElement[];
  private orange: RGB = [0, 0, 0];
  private line: RGB = [0, 0, 0];
  private ground: RGB = [0, 0, 0];
  private washA: RGB = [0, 0, 0];
  private washB: RGB = [0, 0, 0];
  private washC: RGB = [0, 0, 0];
  private last = "";
  private field: ReturnType<typeof mountCanvas> | undefined;
  private stopTheme = () => {};

  constructor(host: HTMLElement, canvas: HTMLCanvasElement, opts: RustOptions) {
    this.host = host;
    this.canvas = canvas;
    this.opts = opts;
    const seed = opts.seed ?? 52;
    this.bend = edgeNoise(seed);
    const random = rng(seed * 7 + 3);
    this.grain = Array.from({ length: grainCount }, () => {
      const d = random();
      return { a: random() * Math.PI * 2, d: d * d * 26, s: 0.6 + random() * 1.7 };
    });
    this.parts = [...host.querySelectorAll<HTMLElement>("[data-rust]")];
  }

  private colors() {
    this.orange = readColor(this.canvas, "var(--primary)");
    this.line = readColor(this.canvas, "var(--foreground)");
    this.ground = readColor(this.canvas, "var(--background)");
    this.washA = readColor(this.canvas, "var(--purple)");
    this.washB = readColor(this.canvas, "var(--pink)");
    this.washC = readColor(this.canvas, "var(--blue)");
    this.last = "";
  }

  edge(f: Front, angle: number, smooth = false): number {
    return Math.max(0, f.r * (1 + f.rough * this.bend(angle, f.r, smooth)));
  }

  private outline(ctx: CanvasRenderingContext2D, f: Front, inset: number, smooth = false) {
    ctx.beginPath();
    const sides = Math.max(120, Math.min(900, Math.round((f.r * Math.PI * 2) / sideStep)));
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const r = Math.max(0, this.edge(f, a, smooth) - inset);
      const x = f.x + Math.cos(a) * r;
      const y = f.y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  private paintWash(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.fillStyle = rgba(this.ground);
    ctx.fillRect(0, 0, w, h);
    const spots: [RGB, number, number, number, number][] = [
      [this.washA, 0.5, 0.18, 0.62, 0.42],
      [this.washB, 0.86, 0.86, 0.48, 0.3],
      [this.washC, 0.08, 0.92, 0.4, 0.2],
    ];
    for (const [c, x, y, rad, a] of spots) {
      const g = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, rad * Math.max(w, h));
      g.addColorStop(0, rgba(c, a));
      g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private paintLine(ctx: CanvasRenderingContext2D, w: number, h: number, f: Front) {
    ctx.clearRect(0, 0, w, h);
    const at = (x: number) => Math.min(h, f.y + f.rough * this.bend((x / Math.max(1, w)) * Math.PI * 2, 400, false));
    ctx.fillStyle = rgba(this.orange);
    for (const g of this.grain) {
      const x = (g.a / (Math.PI * 2)) * w;
      ctx.beginPath();
      ctx.arc(x, at(x) + g.d, g.s * (1 - g.d / 30), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = rgba(this.orange);
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let x = 0; x <= w + sideStep; x += sideStep) {
      if (x === 0) ctx.moveTo(x, at(x));
      else ctx.lineTo(x, at(x));
    }
    ctx.stroke();
  }

  private paint(ctx: CanvasRenderingContext2D, w: number, h: number, f: Front) {
    if (this.opts.line) {
      this.paintLine(ctx, w, h, f);
      return;
    }
    ctx.clearRect(0, 0, w, h);
    if (this.opts.wash) {
      this.paintWash(ctx, w, h);
      if (f.r > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = rgba(this.ground);
        this.outline(ctx, f, 0);
        ctx.fill();
        ctx.restore();
      }
    }
    if (f.r <= 0.5) return;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = rgba(this.line, 0.22);
    ctx.lineWidth = 1.25;
    for (let i = 1; i <= (this.opts.rings === false ? 0 : ringCount); i++) {
      if (f.r - i * ringGap <= 0) break;
      ctx.setLineDash([40 + i * 70, 14 + i * 10]);
      this.outline(ctx, f, i * ringGap, true);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = rgba(this.orange);
    const spread = Math.min(1, f.r / 90);
    for (const g of this.grain) {
      const r = this.edge(f, g.a) + g.d * spread;
      ctx.beginPath();
      ctx.arc(
        f.x + Math.cos(g.a) * r,
        f.y + Math.sin(g.a) * r,
        g.s * (1 - g.d / 30) * Math.max(0.4, spread),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.strokeStyle = rgba(this.orange);
    ctx.lineWidth = 3;
    this.outline(ctx, f, 0);
    ctx.stroke();
  }

  private convert(f: Front) {
    const lags = this.opts.lags ?? [56, 120];
    const box = this.canvas.getBoundingClientRect();
    for (const el of this.parts) {
      const b = el.getBoundingClientRect();
      const x = b.left + b.width / 2 - box.left;
      const y = b.top + b.height / 2 - box.top;
      const depth = this.edge(f, Math.atan2(y - f.y, x - f.x)) - Math.hypot(x - f.x, y - f.y);
      const stage: Stage = depth < 0 ? 0 : depth < lags[0] ? 1 : depth < lags[1] ? 2 : 3;
      const next = String(stage);
      if (el.dataset.stage !== next) el.dataset.stage = next;
    }
  }

  mount() {
    this.colors();
    this.stopTheme = onThemeChange(() => this.colors());
    this.field = mountCanvas(this.canvas, {
      animate: true,
      dpr: 1.5,
      setup: () => {
        this.last = "";
      },
      draw: ({ ctx, w, h }) => {
        const f = this.opts.front(w, h);
        const key = [w, h, f.x | 0, f.y | 0, f.r | 0, f.rough].join();
        if (key === this.last) return;
        this.last = key;
        this.host.dataset.live = "";
        const reach = f.r * (1 - f.rough * 0.5);
        const idle = this.opts.line ? f.y < 0 : f.r <= 0.5 ? !this.opts.wash : reach > farthest(f.x, f.y, w, h) + 40;
        this.canvas.style.visibility = idle ? "hidden" : "";
        this.paint(ctx, w, h, f);
        this.convert(f);
      },
    });
    return () => {
      this.field?.destroy();
      this.stopTheme();
      delete this.host.dataset.live;
    };
  }
}

export function mountRust(host: HTMLElement, canvas: HTMLCanvasElement, opts: RustOptions): () => void {
  return new Rust(host, canvas, opts).mount();
}

export const restful = () => reducedMotion();
