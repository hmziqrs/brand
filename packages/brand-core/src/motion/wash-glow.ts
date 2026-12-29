import { pointerHost, reducedMotion } from "./canvas.ts";

export function followGlow(el: HTMLElement, onFrame: (x: number, y: number, on: boolean) => void) {
  const area = pointerHost(el);
  const still = reducedMotion();
  let x = 0;
  let y = 0;
  let on = false;
  let tx = 0;
  let ty = 0;
  let raf = 0;
  let rect: DOMRect | undefined;
  const invalidate = () => {
    rect = undefined;
  };
  const step = () => {
    x += (tx - x) * 0.16;
    y += (ty - y) * 0.16;
    onFrame(x, y, on);
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(step) : 0;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const r = rect ?? (rect = el.getBoundingClientRect());
    tx = e.clientX - r.left;
    ty = e.clientY - r.top;
    if (!on || still) {
      x = tx;
      y = ty;
      on = true;
      onFrame(x, y, on);
      return;
    }
    if (!raf) raf = requestAnimationFrame(step);
  };
  const leave = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    on = false;
    rect = undefined;
    onFrame(x, y, on);
  };
  area.addEventListener("pointerenter", invalidate, { passive: true });
  area.addEventListener("pointermove", move, { passive: true });
  area.addEventListener("pointerleave", leave, { passive: true });
  window.addEventListener("scroll", invalidate, { passive: true });
  window.addEventListener("resize", invalidate, { passive: true });
  return () => {
    area.removeEventListener("pointerenter", invalidate);
    area.removeEventListener("pointermove", move);
    area.removeEventListener("pointerleave", leave);
    window.removeEventListener("scroll", invalidate);
    window.removeEventListener("resize", invalidate);
    cancelAnimationFrame(raf);
  };
}

export const glowMask = (x: number, y: number, radius: number) =>
  `radial-gradient(circle ${radius}px at ${x}px ${y}px, black 0%, rgb(0 0 0 / 0.5) 45%, transparent 100%)`;
