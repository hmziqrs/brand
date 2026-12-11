import { untrack } from "svelte";

export function delayed(flag: () => boolean, ms = 300): { readonly current: boolean } {
  let current = $state(false);
  $effect(() => {
    if (!flag()) {
      current = false;
      return undefined;
    }
    const timer = setTimeout(() => (current = true), ms);
    return () => {
      clearTimeout(timer);
      current = false;
    };
  });
  return {
    get current() {
      return current;
    },
  };
}

export function debounced<T>(value: () => T, ms = 250): { readonly current: T } {
  let current = $state<T>(value());
  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    const next = value();
    if (untrack(() => current) === next) return undefined;
    clearTimeout(timer);
    timer = setTimeout(() => (current = next), ms);
    return () => clearTimeout(timer);
  });
  return {
    get current() {
      return current;
    },
  };
}

const plainClick = (event: MouseEvent) =>
  !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

function externalAnchor(anchor: HTMLAnchorElement): boolean {
  if (anchor.hasAttribute("download")) return true;
  if (anchor.rel.split(/\s+/).includes("external")) return true;
  return Boolean(anchor.target) && anchor.target !== "_self";
}

function leaveGuard(dirty: () => boolean, event: MouseEvent): boolean {
  if (!dirty() || !plainClick(event)) return false;
  const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!anchor) return false;
  const href = anchor.getAttribute("href") ?? "";
  if (href === "" || href.startsWith("#") || externalAnchor(anchor)) return false;
  const url = new URL(href, location.href);
  const samePage = url.pathname === location.pathname && url.search === location.search;
  return /^https?:$/.test(url.protocol) && url.origin === location.origin && !samePage;
}

export function unsavedChanges(dirty: () => boolean): void {
  $effect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirty()) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const guard = (event: MouseEvent) => {
      if (leaveGuard(dirty, event) && !confirm("Leave with unsaved changes?")) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", guard, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", guard, true);
    };
  });
}
