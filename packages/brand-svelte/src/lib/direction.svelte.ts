import { getContext, setContext } from "svelte";
import { brandDirection } from "./i18n.js";

export type KitDirection = "ltr" | "rtl";

type DirectionAnchor = { element: HTMLElement | null };

const ANCHOR = Symbol.for("brand-kit.direction-anchor");

export function trackDirection(
  prop: () => KitDirection | undefined,
  element: () => HTMLElement | null | undefined,
): { readonly current: KitDirection } {
  const fallback = brandDirection();
  let dom = $state<KitDirection | null>(null);
  $effect(() => {
    const node = element();
    if (!node || prop()) return undefined;
    return observeDirection(node, (value) => {
      dom = value;
    });
  });
  return {
    get current() {
      return prop() ?? dom ?? fallback;
    },
  };
}

function observeDirection(node: HTMLElement, onChange: (value: KitDirection) => void): () => void {
  const context = node.parentElement ?? document.documentElement;
  const read = () => onChange(getComputedStyle(context).direction === "rtl" ? "rtl" : "ltr");
  read();
  const observer = new MutationObserver(read);
  observer.observe(context.closest("[dir]") ?? document.documentElement, {
    attributes: true,
    attributeFilter: ["dir"],
  });
  return () => observer.disconnect();
}

export function readDirectionAnchor(): () => HTMLElement | null {
  const anchor = getContext<DirectionAnchor | undefined>(ANCHOR);
  return () => anchor?.element ?? null;
}

export function provideDirectionAnchor(element?: () => HTMLElement | null | undefined): DirectionAnchor {
  const anchor = $state<DirectionAnchor>({ element: null });
  setContext(ANCHOR, anchor);
  if (element) {
    $effect(() => {
      anchor.element = element() ?? null;
    });
  }
  return anchor;
}

export function trackPortalDirection(): { readonly current: KitDirection } {
  return trackDirection(() => undefined, readDirectionAnchor());
}

export function shareDirectionAnchor(element: () => HTMLElement | null | undefined): void {
  const anchor = getContext<DirectionAnchor | undefined>(ANCHOR);
  if (!anchor) return;
  $effect(() => {
    anchor.element = element() ?? null;
  });
}
