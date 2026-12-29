import { reducedMotion } from "./canvas.ts";

export const bookSpan = { y: 70, x: 36 } as const;

export const bookRest: readonly [x: number, y: number] = [5, 28];

export const bookTilt = (nx: number, ny: number) => ({ rx: -(ny - 0.5) * bookSpan.x, ry: (nx - 0.5) * bookSpan.y });

export const bookPose = (
  live: { rx: number; ry: number } | null,
  turned: boolean,
  rest: readonly [number, number] = bookRest,
  rtl = false,
) => {
  const dir = rtl ? -1 : 1;
  const tilt = live ? live.ry : rest[1] * dir;
  return {
    x: live ? live.rx : rest[0],
    y: tilt + (turned ? 180 : 0),
    shadowX: tilt * 0.4,
    shadowScale: 1 - Math.abs(tilt) / 180,
  };
};

export function mountBooks(root: ParentNode = document) {
  const stops: (() => void)[] = [];
  for (const host of root.querySelectorAll<HTMLElement>("[data-book]")) {
    const cube = host.querySelector<HTMLElement>("[data-book-cube]");
    const shadow = host.querySelector<HTMLElement>("[data-book-shadow]");
    if (!cube) continue;
    const [rx, ry] = (host.dataset.rest ?? "").split(",").map(Number);
    const resting: [number, number] =
      rx !== undefined && ry !== undefined && Number.isFinite(rx) && Number.isFinite(ry)
        ? [rx, ry]
        : [bookRest[0], bookRest[1]];
    let live: { rx: number; ry: number } | null = null;
    let rtl = getComputedStyle(host).direction === "rtl";
    let rect: DOMRect | undefined;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const pose = bookPose(live, host.getAttribute("aria-pressed") === "true", resting, rtl);
      cube.style.transform = `rotateX(${pose.x}deg) rotateY(${pose.y}deg)`;
      if (shadow) shadow.style.transform = `translateX(${pose.shadowX}%) scaleX(${pose.shadowScale})`;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const invalidateRect = () => {
      rect = undefined;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reducedMotion()) return;
      const r = rect ?? (rect = host.getBoundingClientRect());
      if (!(r.width > 0 && r.height > 0)) return;
      live = bookTilt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      schedule();
    };
    const leave = () => {
      live = null;
      rect = undefined;
      apply();
    };
    const flip = () => {
      host.setAttribute("aria-pressed", String(host.getAttribute("aria-pressed") !== "true"));
      apply();
    };
    const syncDir = () => {
      rtl = getComputedStyle(host).direction === "rtl";
      apply();
    };
    host.addEventListener("pointerenter", invalidateRect, { passive: true });
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave, { passive: true });
    host.addEventListener("click", flip);
    const observer = new MutationObserver(apply);
    observer.observe(host, { attributes: true, attributeFilter: ["aria-pressed"] });
    const dirTargets: Element[] = [];
    for (let el: Element | null = host; el; el = el.parentElement) {
      if (el.hasAttribute("dir") || el === document.documentElement) dirTargets.push(el);
    }
    const dirObserver = new MutationObserver(syncDir);
    for (const target of dirTargets) {
      dirObserver.observe(target, { attributes: true, attributeFilter: ["dir"] });
    }
    apply();
    stops.push(() => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      dirObserver.disconnect();
      host.removeEventListener("pointerenter", invalidateRect);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("click", flip);
    });
  }
  return () => stops.forEach((stop) => stop());
}
