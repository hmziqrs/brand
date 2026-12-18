export type RGB = [number, number, number];

let probeCtx: CanvasRenderingContext2D | null | undefined;

function colorContext(): CanvasRenderingContext2D | null {
  if (probeCtx !== undefined) return probeCtx;
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  probeCtx = c.getContext("2d", { willReadFrequently: true });
  return probeCtx;
}

export function readColor(host: Element, css: string): RGB {
  const probe = document.createElement("span");
  probe.style.color = css;
  probe.style.display = "none";
  host.appendChild(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  const x = colorContext();
  if (!x) return [0, 0, 0];
  x.clearRect(0, 0, 1, 1);
  x.fillStyle = resolved;
  x.fillRect(0, 0, 1, 1);
  const d = x.getImageData(0, 0, 1, 1).data;
  return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0];
}

export const rgba = ([r, g, b]: RGB, a = 1) => `rgba(${r},${g},${b},${a})`;

export const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const bayer8 = (() => {
  const m = [
    [0, 32, 8, 40, 2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21],
  ];
  return (x: number, y: number) => ((m[y & 7]?.[x & 7] ?? 0) + 0.5) / 64;
})();

export const sansFamily = (el: Element) =>
  getComputedStyle(el).getPropertyValue("--font-sans").trim() || '"Onest Variable", sans-serif';

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

export const reducedMotion = () =>
  typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export const isDark = (el: Element) => el.closest(".dark, .light")?.classList.contains("dark") ?? false;

export function onThemeChange(fn: () => void) {
  const mo = new MutationObserver(fn);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
  return () => mo.disconnect();
}

export const pointerHost = (el: HTMLElement): HTMLElement => {
  const host = el.closest<HTMLElement>("[data-pointer-host]") ?? el.parentElement;
  if (!host) throw new Error("Pointer host is missing.");
  return host;
};

type Frame = { ctx: CanvasRenderingContext2D; w: number; h: number; t: number; dt: number };

export function mountCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    animate: boolean;
    setup?: (f: Omit<Frame, "t" | "dt">) => void;
    draw: (f: Frame) => void;
    dpr?: number;
  },
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { still: true, redraw: () => {}, destroy() {} };
  let w = 0;
  let h = 0;
  let raf = 0;
  let inView = true;
  let last = 0;
  let t = 0;
  const still = !opts.animate || reducedMotion();

  const size = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(opts.dpr ?? devicePixelRatio ?? 1, 2);
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    opts.setup?.({ ctx, w, h });
    if (still) opts.draw({ ctx, w, h, t, dt: 0 });
  };

  const playing = () => inView && !document.hidden;

  const loop = (now: number) => {
    if (!playing()) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    t += dt;
    opts.draw({ ctx, w, h, t, dt });
  };

  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const resume = () => {
    if (still || raf || !playing()) return;
    last = 0;
    raf = requestAnimationFrame(loop);
  };

  const follow = () => (playing() ? resume() : pause());

  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  const io = new IntersectionObserver((e) => {
    inView = e.some((x) => x.isIntersecting);
    follow();
  });
  io.observe(canvas);
  size();
  if (!still) {
    document.addEventListener("visibilitychange", follow);
    resume();
  }

  return {
    still,
    redraw: () => opts.draw({ ctx, w, h, t, dt: 0 }),
    destroy() {
      pause();
      document.removeEventListener("visibilitychange", follow);
      ro.disconnect();
      io.disconnect();
    },
  };
}

export type Pointer = { x: number; y: number; inside: boolean; live: boolean; speed: number; dwell: number };

export function trackPointer(canvas: HTMLCanvasElement, onMove?: () => void) {
  const host = pointerHost(canvas);
  const p: Pointer = { x: -1e4, y: -1e4, inside: false, live: false, speed: 0, dwell: 0 };
  let tx = -1e4;
  let ty = -1e4;
  let idle = 99;
  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    tx = e.clientX - r.left;
    ty = e.clientY - r.top;
    if (!p.inside) {
      p.x = tx;
      p.y = ty;
    }
    p.inside = true;
    idle = 0;
    onMove?.();
  };
  const leave = () => (p.inside = false);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  return {
    p,
    step(
      dt: number,
      w: number,
      h: number,
      t: number,
      { ghost = true, ease = 10 }: { ghost?: boolean | "hop"; ease?: number } = {},
    ) {
      idle += dt;
      const real = p.inside && idle < 4;
      if (!real && ghost === "hop") {
        const r = rng(Math.floor(t / 3.4) * 7919 + 13);
        tx = w * (0.45 + r() * 0.5);
        ty = h * (0.12 + r() * 0.76);
      } else if (!real && ghost) {
        tx = w * (0.62 + 0.26 * Math.cos(t * 0.37));
        ty = h * (0.5 + 0.3 * Math.sin(t * 0.61));
      }
      const k = dt ? 1 - Math.exp(-dt * ease) : 1;
      const ox = p.x;
      const oy = p.y;
      p.x += (tx - p.x) * k;
      p.y += (ty - p.y) * k;
      const sp = dt ? Math.hypot(p.x - ox, p.y - oy) / dt : 0;
      p.speed += (sp - p.speed) * Math.min(1, dt * 8);
      p.live = real || Boolean(ghost);
      p.dwell = p.speed < 60 && p.live ? p.dwell + dt : 0;
    },
    snap() {
      p.x = tx;
      p.y = ty;
      p.live = p.inside;
    },
    destroy() {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    },
  };
}

export function valueNoise(seed = 1) {
  const r = rng(seed);
  const perm = new Uint8Array(512);
  const vals = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    perm[i] = i;
    vals[i] = r();
  }
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const tmp = perm[i] ?? 0;
    perm[i] = perm[j] ?? 0;
    perm[j] = tmp;
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i] ?? 0;
  const at = (x: number, y: number) => vals[perm[((perm[x & 255] ?? 0) + y) & 511] ?? 0] ?? 0;
  const s = (t: number) => t * t * (3 - 2 * t);
  const n = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = s(x - xi);
    const fy = s(y - yi);
    const a = at(xi, yi);
    const b = at(xi + 1, yi);
    const c = at(xi, yi + 1);
    const d = at(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  return (x: number, y: number, oct = 3) => {
    let v = 0;
    let amp = 0.5;
    let f = 1;
    let norm = 0;
    for (let o = 0; o < oct; o++) {
      v += n(x * f, y * f) * amp;
      norm += amp;
      amp *= 0.5;
      f *= 2.03;
    }
    return v / norm;
  };
}
