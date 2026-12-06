import { mix, mountCanvas, onThemeChange, readColor, rgba, rng, type RGB } from "@hmziq/brand-core/motion/canvas";

export type StringFieldOptions = {
  gap?: number;
  pull?: number;
  rest?: number;
};

const sampleStep = 8;
const waveSpeed = 1150;
const decay = 1.15;
const viscosity = 1000;
const restAlpha = 0.2;
const fingerWidth = 12;
const flickWidth = 26;

type Strum = { x: number; to: number; y: number; slope: number; speed: number; force: number };
type Cursor = { clientX: number; clientY: number; x: number; y: number; last: number; inside: boolean; moved: boolean };

class StringField {
  private readonly canvas: HTMLCanvasElement;
  private readonly gap: number;
  private readonly pull: number;
  private readonly rest: number;
  private readonly limit: number;
  private readonly random = rng(7);
  private count = 0;
  private samples = 2;
  private ds = sampleStep;
  private left = 0;
  private u = new Float32Array(0);
  private v = new Float32Array(0);
  private glow = new Float32Array(0);
  private awake = new Uint8Array(0);
  private held = new Uint8Array(0);
  private ink: RGB = [0, 0, 0];
  private hot: RGB = [0, 0, 0];
  private strum: Strum | null = null;
  private quiet: number;
  private strums = 0;
  private dirty = true;
  private readonly cursor: Cursor = { clientX: 0, clientY: 0, x: 0, y: 0, last: 0, inside: false, moved: false };
  private field: ReturnType<typeof mountCanvas> | undefined;
  private stopTheme = () => {};

  constructor(canvas: HTMLCanvasElement, options: StringFieldOptions) {
    this.canvas = canvas;
    this.gap = options.gap ?? 22;
    this.pull = options.pull ?? this.gap * 0.9;
    this.rest = options.rest ?? 5;
    this.limit = this.pull * 1.25;
    this.quiet = this.rest - 0.7;
  }

  private colors() {
    this.ink = readColor(this.canvas, "var(--foreground)");
    this.hot = readColor(this.canvas, "var(--primary)");
    this.dirty = true;
  }

  private stringX(i: number) {
    return Math.round(this.left + i * this.gap) + 0.5;
  }

  private firstRight(x: number) {
    return Math.max(0, Math.ceil((x - this.left) / this.gap));
  }

  private lastLeft(x: number) {
    return Math.min(this.count - 1, Math.floor((x - this.left) / this.gap));
  }

  private press(i: number, y: number, depth: number, width: number, add: boolean) {
    const o = i * this.samples;
    const reach = Math.ceil((width * 2.5) / this.ds);
    const mid = Math.round(y / this.ds);
    const way = Math.sign(depth);
    for (let j = Math.max(1, mid - reach); j <= Math.min(this.samples - 2, mid + reach); j++) {
      const q = (j * this.ds - y) / width;
      const shape = depth * Math.exp(-q * q);
      if (add) this.u[o + j] = Math.max(-this.limit, Math.min(this.limit, this.u[o + j] + shape));
      else if (j === mid || (shape - this.u[o + j]) * way > 0) {
        this.u[o + j] = shape;
        this.v[o + j] = 0;
      }
    }
    this.awake[i] = 1;
  }

  private releaseAll() {
    this.held.fill(0);
  }

  private readCursor(w: number, h: number) {
    if (!this.cursor.moved) return false;
    this.cursor.moved = false;
    const box = this.canvas.getBoundingClientRect();
    const x = this.cursor.clientX - box.left;
    const y = this.cursor.clientY - box.top;
    const inside = x >= 0 && x <= w && y >= 0 && y <= h;
    this.cursor.last = this.cursor.inside && inside ? this.cursor.x : x;
    this.cursor.x = x;
    this.cursor.y = y;
    if (this.cursor.inside && !inside) this.releaseAll();
    this.cursor.inside = inside;
    return inside;
  }

  private pluck() {
    const { x, y, last } = this.cursor;
    const from = this.firstRight(Math.min(last, x));
    const to = this.lastLeft(Math.max(last, x));
    for (let i = from; i <= to; i++) {
      const at = this.stringX(i);
      if (at === last || this.held[i]) continue;
      const depth = x - at;
      if (Math.abs(depth) > this.pull) this.press(i, y, Math.sign(depth) * this.pull * 0.62, flickWidth, true);
      else this.held[i] = 1;
      this.quiet = 0;
    }
    for (let i = 0; i < this.count; i++) {
      if (!this.held[i]) continue;
      const depth = x - this.stringX(i);
      if (Math.abs(depth) > this.pull) this.held[i] = 0;
      else this.press(i, y, depth, fingerWidth, false);
    }
  }

  private startStrum(w: number, h: number) {
    const opening = this.strums++ === 0;
    const rightward = opening || this.random() < 0.5;
    const span = opening ? 1 : 0.3 + this.random() * 0.45;
    const start = opening ? 0 : this.random() * (1 - span);
    const a = w * start;
    const b = w * (start + span);
    this.strum = {
      x: rightward ? a : b,
      to: rightward ? b : a,
      y: h * (0.3 + this.random() * 0.45),
      slope: (this.random() - 0.5) * 0.5,
      speed: 1000 + this.random() * 900,
      force: opening ? 0.5 : 0.36,
    };
  }

  private playStrum(dt: number, w: number, h: number) {
    this.quiet += dt;
    if (!this.strum) {
      if (this.quiet > this.rest) this.startStrum(w, h);
      return;
    }
    const strum = this.strum;
    const way = Math.sign(strum.to - strum.x) || 1;
    const next = way > 0 ? Math.min(strum.to, strum.x + strum.speed * dt) : Math.max(strum.to, strum.x - strum.speed * dt);
    const from = this.firstRight(Math.min(strum.x, next));
    const to = this.lastLeft(Math.max(strum.x, next));
    for (let i = from; i <= to; i++) {
      if (this.stringX(i) === strum.x) continue;
      this.press(i, Math.max(h * 0.12, Math.min(h * 0.88, strum.y)), way * this.pull * strum.force, flickWidth, true);
    }
    strum.y += strum.slope * Math.abs(next - strum.x);
    strum.x = next;
    if (next !== strum.to) return;
    this.strum = null;
    this.quiet = 0;
  }

  private simulate(dt: number) {
    const steps = Math.max(1, Math.ceil((waveSpeed * dt) / (this.ds * 0.9)));
    const tick = dt / steps;
    const tension = (waveSpeed / this.ds) ** 2 * tick;
    const keep = Math.exp(-decay * tick);
    const smooth = Math.min(0.4, (viscosity * tick) / (this.ds * this.ds));
    const rise = 1 - Math.exp(-dt * 20);
    const fall = 1 - Math.exp(-dt * 2.4);
    let ringing = false;
    for (let i = 0; i < this.count; i++) {
      if (!this.awake[i]) continue;
      const o = i * this.samples;
      const end = o + this.samples - 1;
      for (let s = 0; s < steps; s++) this.step(i, o, end, { tension, keep, smooth, tick });
      let reach = 0;
      let rate = 0;
      for (let p = o + 1; p < end; p++) {
        reach = Math.max(reach, Math.abs(this.u[p]));
        rate = Math.max(rate, Math.abs(this.v[p]));
      }
      const target = Math.min(1, reach / (this.pull * 0.42));
      this.glow[i] += (target - this.glow[i]) * (target > this.glow[i] ? rise : fall);
      if (!this.held[i] && reach < 0.04 && rate < 1.5 && this.glow[i] < 0.01) {
        this.u.fill(0, o, end + 1);
        this.v.fill(0, o, end + 1);
        this.glow[i] = 0;
        this.awake[i] = 0;
      } else ringing = true;
    }
    return ringing;
  }

  private step(i: number, o: number, end: number, { tension, keep, smooth, tick }: { tension: number; keep: number; smooth: number; tick: number }) {
    for (let p = o + 1; p < end; p++) this.v[p] = (this.v[p] + tension * (this.u[p - 1] - 2 * this.u[p] + this.u[p + 1])) * keep;
    let before = this.v[o];
    for (let p = o + 1; p < end; p++) {
      const here = this.v[p];
      this.v[p] = here + smooth * (before - 2 * here + this.v[p + 1]);
      before = here;
    }
    for (let p = o + 1; p < end; p++) this.u[p] += this.v[p] * tick;
    if (this.held[i]) this.press(i, this.cursor.y, this.cursor.x - this.stringX(i), fingerWidth, false);
  }

  private paint(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const { ink, hot, count, awake, u, glow } = this;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(ink, restAlpha);
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      if (awake[i]) continue;
      const x = this.stringX(i);
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    ctx.stroke();
    for (let i = 0; i < count; i++) {
      if (!awake[i]) continue;
      const o = i * this.samples;
      const x = this.stringX(i);
      const g = glow[i];
      ctx.lineWidth = 1 + g * 0.5;
      ctx.strokeStyle = rgba(mix(ink, hot, 1 - (1 - g) ** 3), restAlpha + (1 - restAlpha) * g);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let j = 1; j < this.samples - 2; j++) {
        const ax = x + u[o + j];
        const bx = x + u[o + j + 1];
        ctx.quadraticCurveTo(ax, j * this.ds, (ax + bx) / 2, (j + 0.5) * this.ds);
      }
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  }

  private setup(w: number, h: number) {
    this.count = Math.max(1, Math.floor(w / this.gap));
    this.left = (w - (this.count - 1) * this.gap) / 2;
    this.samples = Math.max(3, Math.round(h / sampleStep) + 1);
    this.ds = h / (this.samples - 1);
    this.u = new Float32Array(this.count * this.samples);
    this.v = new Float32Array(this.count * this.samples);
    this.glow = new Float32Array(this.count);
    this.awake = new Uint8Array(this.count);
    this.held = new Uint8Array(this.count);
    this.colors();
  }

  mount() {
    this.field = mountCanvas(this.canvas, {
      animate: true,
      setup: ({ w, h }) => this.setup(w, h),
      draw: ({ ctx, w, h, dt }) => {
        let ringing = false;
        if (dt) {
          if (this.readCursor(w, h)) this.pluck();
          this.playStrum(dt, w, h);
          ringing = this.simulate(dt);
        }
        if (!ringing && !this.dirty) return;
        this.paint(ctx, w, h);
        this.dirty = ringing;
      },
    });
    this.stopTheme = onThemeChange(() => {
      this.colors();
      if (this.field?.still) this.field.redraw();
    });
    return this.field;
  }

  dispose() {
    this.stopTheme();
    this.field?.destroy();
  }

  move(e: PointerEvent) {
    this.cursor.clientX = e.clientX;
    this.cursor.clientY = e.clientY;
    this.cursor.moved = true;
  }

  leave() {
    this.cursor.inside = false;
    this.releaseAll();
  }
}

export function mountStringField(canvas: HTMLCanvasElement, options: StringFieldOptions = {}) {
  const field = new StringField(canvas, options);
  const canvasField = field.mount();
  const move = (e: PointerEvent) => field.move(e);
  const leave = () => field.leave();
  if (!canvasField.still) {
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
  }
  return () => {
    removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave);
    field.dispose();
  };
}