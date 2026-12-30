import type { RailDriver, RailGroupData, RailItemData } from "./props/navigation.ts";
import { RAIL_CHANGE_EVENT } from "./event-names.ts";
import { activeHeading, isRendered, scrollSpy } from "./scroll-spy.ts";

export { RAIL_CHANGE_EVENT };

export type RailBox = { x: number; y: number; height: number };
export type RailRect = { left: number; right: number; top: number; height: number };

export function railOffset(container: RailRect, item: RailRect, rtl: boolean): RailBox {
  return {
    x: rtl ? item.right - container.right : item.left - container.left,
    y: item.top - container.top,
    height: item.height,
  };
}

export function railMarkerBox(
  root: HTMLElement,
  link: HTMLElement | null = root.querySelector<HTMLElement>("a[aria-current]"),
): RailBox | undefined {
  if (!link || !link.offsetParent) return undefined;
  return railOffset(
    root.getBoundingClientRect(),
    link.getBoundingClientRect(),
    getComputedStyle(root).direction === "rtl",
  );
}

export function placeRailMarker(
  root: HTMLElement,
  marker: HTMLElement,
  link?: HTMLElement | null,
): RailBox | undefined {
  const box = railMarkerBox(root, link);
  if (!box) {
    delete marker.dataset.placed;
    return undefined;
  }
  marker.style.transform = `translate(${box.x}px, ${box.y}px)`;
  marker.style.height = `${box.height}px`;
  marker.dataset.placed = "";
  return box;
}

export function railSpy(
  ids: readonly string[],
  onChange: (id: string) => void,
  options: { initial?: boolean } = {},
): () => void {
  if (options.initial !== false) {
    const id = activeHeading(ids);
    if (id) onChange(id);
  }
  return scrollSpy([...ids], onChange);
}

function railMatches(item: RailItemData, current: string | undefined): boolean {
  return current !== undefined && (item.id === current || item.href === current);
}

export function railFind(items: readonly RailItemData[], current: string | undefined): RailItemData | undefined {
  for (const item of items) {
    if (railMatches(item, current)) return item;
    const hit = railFind(item.children ?? [], current);
    if (hit) return hit;
  }
  return undefined;
}

export function railContains(item: RailItemData, current: string | undefined): boolean {
  return railMatches(item, current) || (item.children ?? []).some((child) => railContains(child, current));
}

export function railLinkId(link: HTMLAnchorElement): string {
  return decodeURIComponent(link.hash.slice(1));
}

function isVisibleWithin(el: Element, root: HTMLElement): boolean {
  for (let node: Element | null = el; node && node !== root; node = node.parentElement) {
    if (node.hasAttribute("hidden")) return false;
  }
  return true;
}

export type RailStore = Pick<Storage, "getItem" | "setItem">;

export function railStore(): RailStore | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function railStorageKey(persistKey: string): string {
  return `brand-rail:${persistKey}`;
}

export function railGroupListId(slot: string, index: number): string {
  return `${slot}-group-${index}`;
}

export function railFoldedIds(raw: string | null | undefined): readonly string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((id): id is string => typeof id === "string"))];
  } catch {
    return [];
  }
}

export function readRailFolded(store: RailStore | undefined, storageKey: string): readonly string[] {
  try {
    return railFoldedIds(store?.getItem(storageKey));
  } catch {
    return [];
  }
}

export function writeRailFolded(store: RailStore | undefined, storageKey: string, folded: readonly string[]): void {
  try {
    store?.setItem(storageKey, JSON.stringify(folded));
  } catch {}
}

export function railSetFolded(folded: readonly string[], id: string, isFolded: boolean): readonly string[] {
  if (folded.includes(id) === isFolded) return folded;
  return isFolded ? [...folded, id] : folded.filter((item) => item !== id);
}

export function railHoldsCurrent(items: readonly RailItemData[], current: string | undefined): boolean {
  return items.some((item) => railContains(item, current));
}

export function railUnfoldCurrent(
  folded: readonly string[],
  groups: readonly RailGroupData[],
  current: string | undefined,
): readonly string[] {
  const held = groups.flatMap((group) => (group.title && railHoldsCurrent(group.items, current) ? [group.title] : []));
  const next = folded.filter((id) => !held.includes(id));
  return next.length === folded.length ? folded : next;
}

export function syncRailItems(root: HTMLElement): HTMLAnchorElement[] {
  const links = [...root.querySelectorAll<HTMLAnchorElement>("a[href^='#']")];
  const entries = links.map((link) => {
    const found = link.closest<HTMLElement>("[data-rail-item]");
    const item = found && root.contains(found) ? found : link;
    const target = document.getElementById(railLinkId(link));
    const hidden = target !== null && !isRendered(target);
    return { link, item, hidden };
  });
  for (const { item, hidden } of entries) {
    if (item.hidden !== hidden) item.hidden = hidden;
  }
  return links.filter((link) => isVisibleWithin(link, root));
}

export function watchRailLayout(onLayout: () => void): () => void {
  const observer = new MutationObserver(onLayout);
  observer.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
  return () => observer.disconnect();
}

function groupList(root: HTMLElement, toggle: HTMLElement): HTMLElement | null {
  const controls = toggle.getAttribute("aria-controls");
  return controls ? root.querySelector<HTMLElement>(`[id="${controls}"]`) : null;
}

function setGroupOpen(root: HTMLElement, toggle: HTMLElement, open: boolean): void {
  toggle.setAttribute("aria-expanded", String(open));
  const list = groupList(root, toggle);
  if (list) list.hidden = !open;
}

function handleRailClick(event: Event, root: HTMLElement, storageKey: string | undefined, place: () => void): void {
  if (!(event.target instanceof Element)) return;
  const group = event.target.closest<HTMLElement>("[data-rail-group-toggle]");
  if (group && root.contains(group)) {
    const open = group.getAttribute("aria-expanded") !== "true";
    setGroupOpen(root, group, open);
    if (storageKey) {
      const store = railStore();
      const folded = railSetFolded(readRailFolded(store, storageKey), group.dataset.railGroupToggle ?? "", !open);
      writeRailFolded(store, storageKey, folded);
    }
    place();
    return;
  }
  const toggle = event.target.closest<HTMLElement>("[data-rail-toggle]");
  if (!toggle || !root.contains(toggle)) return;
  const open = toggle.getAttribute("aria-expanded") !== "true";
  toggle.setAttribute("aria-expanded", String(open));
  const label = open ? toggle.dataset.collapseLabel : toggle.dataset.expandLabel;
  if (label !== undefined && toggle.hasAttribute("aria-label")) toggle.setAttribute("aria-label", label);
  const controls = toggle.getAttribute("aria-controls");
  const list = controls ? document.getElementById(controls) : null;
  if (list) list.hidden = !open;
  place();
}

export function bindRail(root: HTMLElement): () => void {
  const marker = root.querySelector<HTMLElement>("[data-rail-marker]");
  const driver = root.dataset.railDriver as RailDriver | undefined;
  const storageKey = root.dataset.railStorage;
  const groupToggles = [...root.querySelectorAll<HTMLElement>("[data-rail-group-toggle]")];
  let frame = 0;
  let resize: ResizeObserver | undefined;
  let layoutObserver: (() => void) | undefined;
  let dirObserver: MutationObserver | undefined;
  let stop: (() => void) | undefined;
  let syncing = false;

  const place = () => {
    if (marker) placeRailMarker(root, marker);
  };

  if (groupToggles.length > 0) {
    const folded = storageKey ? readRailFolded(railStore(), storageKey) : [];
    for (const toggle of groupToggles) {
      const holds = Boolean(groupList(root, toggle)?.querySelector("[aria-current]"));
      setGroupOpen(root, toggle, holds || !folded.includes(toggle.dataset.railGroupToggle ?? ""));
    }
  }

  if (marker) {
    place();
    resize = new ResizeObserver(place);
    resize.observe(root);
    dirObserver = new MutationObserver(place);
    dirObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] });
    frame = requestAnimationFrame(() => {
      frame = 0;
      marker.dataset.glide = "";
    });
  }

  const onClick = (event: Event) => handleRailClick(event, root, storageKey, place);
  root.addEventListener("click", onClick);

  if (driver === "route") {
    root.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }

  const mark = (id: string) => {
    const anchors = [...root.querySelectorAll<HTMLAnchorElement>("a[href^='#']")];
    let active: HTMLAnchorElement | undefined;
    for (const link of anchors) {
      if (railLinkId(link) === id) {
        active = link;
        if (link.getAttribute("aria-current") !== "location") link.setAttribute("aria-current", "location");
      } else if (link.hasAttribute("aria-current")) {
        link.removeAttribute("aria-current");
      }
    }
    place();
    const name = active?.querySelector<HTMLElement>("[data-rail-label]") ?? active;
    const label = name?.textContent?.trim() ?? "";
    root.dispatchEvent(new CustomEvent(RAIL_CHANGE_EVENT, { bubbles: true, detail: { id, label } }));
  };

  const bind = () => {
    stop?.();
    syncing = true;
    const visibleIds = syncRailItems(root).map((link) => railLinkId(link));
    syncing = false;
    stop = railSpy(visibleIds, mark, { initial: true });
  };

  if (driver === "scrollspy" || marker) {
    layoutObserver = watchRailLayout(() => {
      if (syncing) return;
      if (driver === "scrollspy") bind();
      else place();
    });
  }
  if (driver === "scrollspy") bind();

  return () => {
    resize?.disconnect();
    layoutObserver?.();
    dirObserver?.disconnect();
    stop?.();
    root.removeEventListener("click", onClick);
    cancelAnimationFrame(frame);
  };
}
