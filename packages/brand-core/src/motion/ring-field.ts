import { reducedMotion } from "./canvas.ts";

export type RingSet = { cx: number; cy: number; radii: number[]; depth: number };
export type RingStar = { x: number; y: number; r: number };

export const ringFieldSets: RingSet[] = [
  { cx: 104, cy: 18, radii: [14, 20, 26, 32, 38], depth: 1 },
  { cx: -6, cy: 92, radii: [10, 16, 22, 28], depth: 1.6 },
];

export const ringFieldStars: RingStar[] = Array.from({ length: 26 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.678;
  return { x: (a - Math.floor(a)) * 100, y: (b - Math.floor(b)) * 100, r: 0.12 + ((((a * 7) % 1) + 1) % 1) * 0.16 };
});

export const isAccentRing = (set: number, ring: number) => set === 0 && ring === 2;

export const starAt = (star: RingStar, mx: number, my: number) => ({ cx: star.x + mx * 0.4, cy: star.y + my * 0.4 });

export const setTransform = (set: RingSet, mx: number, my: number) =>
  `translate(${(-mx * set.depth * 1.2).toFixed(2)} ${(-my * set.depth * 1.2).toFixed(2)})`;

export function pointerField(
  clientX: number,
  clientY: number,
  box: { left: number; top: number; width: number; height: number },
) {
  if (!(box.width > 0 && box.height > 0)) return undefined;
  const x = ((clientX - box.left) / box.width - 0.5) * 2;
  const y = ((clientY - box.top) / box.height - 0.5) * 2;
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : undefined;
}

export function driftRingField(host: Element, onFrame: (mx: number, my: number) => void) {
  if (reducedMotion()) return () => {};
  let raf = 0;
  let tx = 0;
  let ty = 0;
  let mx = 0;
  let my = 0;
  let visible = true;
  let rect: DOMRect | undefined;
  const invalidate = () => {
    rect = undefined;
  };
  const loop = () => {
    if (!visible || document.hidden) {
      raf = 0;
      return;
    }
    mx += (tx - mx) * 0.05;
    my += (ty - my) * 0.05;
    onFrame(mx, my);
    raf = Math.abs(tx - mx) + Math.abs(ty - my) > 0.0005 ? requestAnimationFrame(loop) : 0;
  };
  const on = (e: PointerEvent) => {
    if (!visible || document.hidden) return;
    const box = rect ?? (rect = host.getBoundingClientRect());
    const p = pointerField(e.clientX, e.clientY, box);
    if (!p) return;
    tx = p.x;
    ty = p.y;
    if (!raf) raf = requestAnimationFrame(loop);
  };
  const onVisibility = () => {
    if (document.hidden && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (!visible && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  });
  io.observe(host);
  addEventListener("pointermove", on, { passive: true });
  addEventListener("scroll", invalidate, { passive: true });
  addEventListener("resize", invalidate, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    io.disconnect();
    removeEventListener("pointermove", on);
    removeEventListener("scroll", invalidate);
    removeEventListener("resize", invalidate);
    document.removeEventListener("visibilitychange", onVisibility);
    cancelAnimationFrame(raf);
  };
}
