export type LiveBentoPreset = "showcase" | "words" | "materials" | "gallery";
export type LiveBentoScene = {
  id: string;
  type: "image" | "text" | "material";
  title: string;
  body: string;
  src?: string;
  alt?: string;
  material?: string;
  shape?: "ring" | "disc" | "tile";
  detail?: string;
};
export type LiveCarouselState = "running" | "paused" | "waiting" | "reduced";

export function carouselIndex(value: number, count: number) {
  return count > 0 ? ((Math.trunc(Number.isFinite(value) ? value : 0) % count) + count) % count : 0;
}

function nextCarouselState(
  count: number,
  paused: boolean,
  reduced: boolean,
  allowMotion: boolean,
  visible: boolean,
): LiveCarouselState {
  if (!count || paused) return "paused";
  if (reduced && !allowMotion) return "reduced";
  if (!visible || document.hidden) return "waiting";
  return "running";
}

export function startLiveCarousel(
  root: HTMLElement,
  onIndex: (index: number) => void,
  onState: (state: LiveCarouselState) => void,
  options: { count: number; interval?: number; autoplay?: boolean; initial?: number },
) {
  const count = Math.max(0, Math.trunc(options.count));
  const wanted = options.interval ?? 6500;
  const interval = Math.max(4000, Number.isFinite(wanted) ? wanted : 6500);
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  let index = carouselIndex(options.initial ?? 0, count);
  let elapsed = 0;
  let last = performance.now();
  let visible = false;
  let paused = options.autoplay === false;
  let allowMotion = false;
  let frame: number | undefined;
  let state: LiveCarouselState | undefined;
  let disposed = false;
  const progress = () => root.style.setProperty("--live-progress", String(elapsed / interval));
  const update = () => {
    if (disposed) return;
    const now = performance.now();
    const delta = now - last;
    last = now;
    if (state === "running") {
      elapsed += delta;
      if (elapsed >= interval) {
        const steps = Math.floor(elapsed / interval);
        elapsed %= interval;
        index = carouselIndex(index + steps, count);
        onIndex(index);
      }
      progress();
    }
    const next = nextCarouselState(count, paused, media.matches, allowMotion, visible);
    if (state !== next) {
      state = next;
      onState(next);
    }
    if (next === "running" && frame === undefined) frame = requestAnimationFrame(tick);
    else if (next !== "running" && frame !== undefined) {
      cancelAnimationFrame(frame);
      frame = undefined;
    }
  };
  function tick() {
    frame = undefined;
    update();
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry) return;
    update();
    visible = entry.isIntersecting;
    update();
  });
  const focus = (event: FocusEvent) => {
    const target = event.target as { closest?: (selector: string) => Element | null } | null;
    if (target?.closest?.("[data-carousel-toggle]")) return;
    update();
    paused = true;
    update();
  };
  observer.observe(root);
  document.addEventListener("visibilitychange", update);
  media.addEventListener("change", update);
  root.addEventListener("focusin", focus);
  progress();
  update();
  return {
    toggle() {
      update();
      const play = paused || state === "reduced";
      if (play && media.matches) allowMotion = true;
      paused = !play;
      update();
    },
    select(value: number) {
      if (disposed || !count) return;
      update();
      index = carouselIndex(value, count);
      elapsed = 0;
      paused = true;
      progress();
      onIndex(index);
      update();
    },
    destroy() {
      disposed = true;
      if (frame !== undefined) cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      media.removeEventListener("change", update);
      root.removeEventListener("focusin", focus);
    },
  };
}
