import { TAB_STRIP_CHANGE_EVENT } from "./event-names.ts";
import type { TabStripDriver } from "./props/navigation.ts";

export { TAB_STRIP_CHANGE_EVENT };

const ITEM = "[data-slot='tab-strip-item']";
const ROOT = "[data-tab-strip-driver]";

const ownerOf = (el: Element): Element | null => el.closest(ROOT);

function isEnabled(item: HTMLElement): boolean {
  return !item.hasAttribute("disabled") && item.getAttribute("aria-disabled") !== "true";
}

function nextEnabled(items: readonly HTMLElement[], from: number, direction: 1 | -1): number | undefined {
  const count = items.length;
  for (let step = 1; step <= count; step++) {
    const index = (((from + direction * step) % count) + count) % count;
    const item = items[index];
    if (item && isEnabled(item)) return index;
  }
  return undefined;
}

export function tabStripKey(
  event: Pick<KeyboardEvent, "key">,
  items: readonly HTMLElement[],
  current: number,
  rtl: boolean,
): number | undefined {
  switch (event.key) {
    case "Home":
      return nextEnabled(items, -1, 1);
    case "End":
      return nextEnabled(items, items.length, -1);
    case "ArrowRight":
      return current < 0 ? undefined : nextEnabled(items, current, rtl ? -1 : 1);
    case "ArrowLeft":
      return current < 0 ? undefined : nextEnabled(items, current, rtl ? 1 : -1);
    default:
      return undefined;
  }
}

export function bindTabStrip(root: HTMLElement): () => void {
  const driver = (root.dataset.tabStripDriver ?? "route") as TabStripDriver;
  const items = (): HTMLElement[] =>
    [...root.querySelectorAll<HTMLElement>(ITEM)].filter((item) => ownerOf(item) === root);

  const itemFor = (target: EventTarget | null): HTMLElement | undefined => {
    if (!(target instanceof Element)) return undefined;
    const item = target.closest<HTMLElement>(ITEM);
    return item && ownerOf(item) === root ? item : undefined;
  };

  const panelOf = (item: HTMLElement): HTMLElement | null => {
    const id = item.getAttribute("aria-controls");
    return id ? root.ownerDocument.getElementById(id) : null;
  };

  const rove = (all: HTMLElement[], index: number) => {
    all.forEach((item, i) => {
      item.tabIndex = i === index ? 0 : -1;
    });
  };

  const select = (index: number, announce: boolean) => {
    const all = items();
    const chosen = all[index];
    if (!chosen) return;
    const value = chosen.dataset.value ?? "";
    root.dataset.value = value;
    if (driver === "pressed") {
      for (const item of all) item.setAttribute("aria-pressed", String(item === chosen));
    }
    if (driver === "panel") {
      for (const item of all) {
        const on = item === chosen;
        item.setAttribute("aria-selected", String(on));
        const panel = panelOf(item);
        if (panel) panel.hidden = !on;
      }
    }
    if (driver === "panel") rove(all, index);
    if (announce) root.dispatchEvent(new CustomEvent(TAB_STRIP_CHANGE_EVENT, { bubbles: true, detail: { value } }));
  };

  if (driver !== "route") {
    const all = items();
    const value = root.dataset.value;
    const active = all.findIndex(
      (item) => item.getAttribute("aria-selected") === "true" || item.getAttribute("aria-pressed") === "true",
    );
    const byValue = value === undefined ? -1 : all.findIndex((item) => item.dataset.value === value);
    const index = active >= 0 ? active : byValue >= 0 ? byValue : all.findIndex(isEnabled);
    if (index >= 0 && driver === "panel") select(index, false);
  }

  const onClick = (event: Event) => {
    if (driver === "route") return;
    const item = itemFor(event.target);
    if (!item || !isEnabled(item)) return;
    select(items().indexOf(item), true);
  };

  const onKeydown = (event: KeyboardEvent) => {
    const item = itemFor(event.target);
    if (!item) return;
    if (driver === "pressed" && (event.key === "Enter" || event.key === " ") && item.localName !== "button") {
      event.preventDefault();
      item.click();
      return;
    }
    if (driver === "pressed") return;
    const all = items();
    const rtl = getComputedStyle(root).direction === "rtl";
    const next = tabStripKey(event, all, all.indexOf(item), rtl);
    if (next === undefined) return;
    event.preventDefault();
    all[next]?.focus();
    if (driver === "panel") select(next, true);
  };

  root.addEventListener("click", onClick);
  root.addEventListener("keydown", onKeydown);

  return () => {
    root.removeEventListener("click", onClick);
    root.removeEventListener("keydown", onKeydown);
  };
}
