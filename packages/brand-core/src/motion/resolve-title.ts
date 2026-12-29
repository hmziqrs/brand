import { reducedMotion } from "./canvas.ts";

export type TitleLetter = { c: string; i: number; off: number };

export function titleWords(text: string): TitleLetter[][] {
  const count = text.replace(/ /g, "").length;
  const mid = (count - 1) / 2;
  let n = 0;
  return text.split(" ").map((w) => [...w].map((c) => ({ c, i: n, off: n++ - mid })));
}

export function revealTitle(host: Element, onVisible: () => void) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      onVisible();
      io.disconnect();
    }
  });
  io.observe(host);
  return () => io.disconnect();
}

export function glowTitle(host: HTMLElement) {
  if (reducedMotion()) return () => {};
  const zone = host.closest("[data-pointer-host]") ?? host.closest("section") ?? host;
  const letters = [...host.querySelectorAll<HTMLElement>("[data-ch]")];
  const lastGlow = new Array<string>(letters.length).fill("");
  let centers: { cx: number; cy: number; radius: number }[] | undefined;
  let raf = 0;
  let x = -1e5;
  let y = -1e5;
  const invalidate = () => {
    centers = undefined;
  };
  const measure = () => {
    centers = letters.map((l) => {
      const r = l.getBoundingClientRect();
      return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, radius: Math.max(160, r.height * 2.2) };
    });
    return centers;
  };
  const paint = () => {
    raf = 0;
    const boxes = centers ?? measure();
    for (let i = 0; i < letters.length; i++) {
      const l = letters[i];
      const box = boxes[i];
      if (!l || !box) continue;
      const dx = box.cx - x;
      const dy = box.cy - y;
      const r = box.radius;
      const d2 = dx * dx + dy * dy;
      const g = d2 < r * r ? Math.max(0, 1 - Math.sqrt(d2) / r) : 0;
      const next = g > 0 ? (g * g).toFixed(3) : "0";
      if (lastGlow[i] !== next) {
        lastGlow[i] = next;
        l.style.setProperty("--g", next);
      }
    }
  };
  const move = (e: Event) => {
    x = (e as PointerEvent).clientX;
    y = (e as PointerEvent).clientY;
    if (!raf) raf = requestAnimationFrame(paint);
  };
  const leave = () => {
    x = y = -1e5;
    if (!raf) raf = requestAnimationFrame(paint);
  };
  zone.addEventListener("pointerenter", invalidate, { passive: true });
  zone.addEventListener("pointermove", move, { passive: true });
  zone.addEventListener("pointerleave", leave, { passive: true });
  window.addEventListener("scroll", invalidate, { passive: true });
  window.addEventListener("resize", invalidate, { passive: true });
  return () => {
    cancelAnimationFrame(raf);
    zone.removeEventListener("pointerenter", invalidate);
    zone.removeEventListener("pointermove", move);
    zone.removeEventListener("pointerleave", leave);
    window.removeEventListener("scroll", invalidate);
    window.removeEventListener("resize", invalidate);
  };
}
