import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { activeHeading } from "../src/scroll-spy";
import {
  RAIL_CHANGE_EVENT,
  bindRail,
  placeRailMarker,
  railContains,
  railFind,
  railLinkId,
  railOffset,
  railSpy,
} from "../src/rail";
import type { RailItemData } from "../src/props/navigation";

const rect = (top: number, height = 0) =>
  ({ top, height, left: 0, right: 0, bottom: top + height, width: 0, x: 0, y: top }) as DOMRect;

function heading(id: string, top: number, rendered = true): HTMLElement {
  const el = document.createElement("h2");
  el.id = id;
  vi.spyOn(el, "getBoundingClientRect").mockReturnValue(rect(top));
  vi.spyOn(el, "getClientRects").mockReturnValue((rendered ? [rect(top)] : []) as unknown as DOMRectList);
  document.body.append(el);
  return el;
}

const tree: RailItemData[] = [
  {
    id: "guide",
    label: "Guide",
    children: [
      { id: "install", label: "Install", href: "/docs/install" },
      {
        id: "api",
        label: "API",
        children: [{ id: "props", label: "Props", href: "/docs/api/props" }],
      },
    ],
  },
];

const disposers: (() => void)[] = [];
const originalHeight = window.innerHeight;

beforeEach(() => {
  Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true });
});

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  Object.defineProperty(window, "innerHeight", { value: originalHeight, configurable: true });
});

describe("railOffset", () => {
  const container = { left: 0, right: 200, top: 10, height: 300 };
  const item = { left: 16, right: 180, top: 50, height: 24 };

  it("places the marker from the left edge in LTR", () => {
    expect(railOffset(container, item, false)).toEqual({ x: 16, y: 40, height: 24 });
  });

  it("places the marker from the right edge in RTL", () => {
    expect(railOffset(container, item, true)).toEqual({ x: -20, y: 40, height: 24 });
  });
});

describe("railFind and railContains", () => {
  it("finds nested children by id and by href", () => {
    expect(railFind(tree, "props")?.label).toBe("Props");
    expect(railFind(tree, "/docs/install")?.label).toBe("Install");
    expect(railFind(tree, "api")?.label).toBe("API");
  });

  it("matches nothing for an undefined current", () => {
    expect(railFind(tree, undefined)).toBeUndefined();
    expect(railContains(tree[0] as RailItemData, undefined)).toBe(false);
  });

  it("reports a group as containing a nested current item", () => {
    expect(railContains(tree[0] as RailItemData, "/docs/api/props")).toBe(true);
    expect(railContains(tree[0] as RailItemData, "missing")).toBe(false);
  });
});

describe("activeHeading", () => {
  it("picks the last heading above the 30% line", () => {
    heading("first", 0);
    heading("second", 200);
    heading("third", 900);
    expect(activeHeading(["first", "second", "third"])).toBe("second");
  });

  it("ignores headings that are not rendered, even when they sit above the line", () => {
    heading("hidden", 0, false);
    heading("shown", 400);
    expect(activeHeading(["hidden", "shown"])).toBe("shown");
  });

  it("falls back to the first existing heading when none is above the line", () => {
    heading("first", 400);
    heading("second", 500);
    expect(activeHeading(["first", "second", "absent"])).toBe("first");
  });
});

describe("railSpy", () => {
  it("reports the active heading synchronously", () => {
    heading("intro", -50);
    heading("usage", 120);
    const onChange = vi.fn();
    disposers.push(railSpy(["intro", "usage"], onChange));
    expect(onChange).toHaveBeenCalledWith("usage");
  });

  it("does not report a heading in a hidden panel", () => {
    heading("intro", -50, false);
    heading("usage", 120);
    const onChange = vi.fn();
    disposers.push(railSpy(["intro", "usage"], onChange));
    expect(onChange).toHaveBeenCalledWith("usage");
  });

  it("stays silent on mount when initial is false", () => {
    heading("intro", -50);
    const onChange = vi.fn();
    disposers.push(railSpy(["intro"], onChange, { initial: false }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("railLinkId", () => {
  it("reads the fragment of the link and decodes it", () => {
    const link = document.createElement("a");
    link.setAttribute("href", "#caf%C3%A9");
    expect(railLinkId(link)).toBe("café");
  });
});

describe("bindRail scroll-spy driver", () => {
  function mountScrollSpy() {
    heading("h-a", -100);
    heading("h-b", 100);
    const root = document.createElement("nav");
    root.dataset.railDriver = "scrollspy";
    root.innerHTML = `<ul>
      <li><a href="#h-a">Alpha</a></li>
      <li id="row-b"><a href="#h-b"><span data-rail-label>Bravo</span></a></li>
    </ul>`;
    document.body.append(root);
    const events: CustomEvent[] = [];
    root.addEventListener(RAIL_CHANGE_EVENT, (event) => events.push(event as CustomEvent));
    disposers.push(bindRail(root));
    return { root, events };
  }

  it("marks the link of the active heading and announces it", () => {
    const { root, events } = mountScrollSpy();
    expect(root.querySelector('a[href="#h-b"]')?.getAttribute("aria-current")).toBe("location");
    expect(root.querySelector('a[href="#h-a"]')?.hasAttribute("aria-current")).toBe(false);
    expect(events.at(-1)?.detail).toEqual({ id: "h-b", label: "Bravo" });
  });

  it("keeps the server-rendered current link when no heading matches", () => {
    const root = document.createElement("nav");
    root.dataset.railDriver = "scrollspy";
    root.innerHTML = `<ul><li><a href="#missing-a" aria-current="location">A</a></li><li><a href="#missing-b">B</a></li></ul>`;
    document.body.append(root);
    disposers.push(bindRail(root));
    expect(root.querySelector('a[href="#missing-a"]')?.getAttribute("aria-current")).toBe("location");
  });

  it("binds again when an item is hidden by a filter", async () => {
    const { root, events } = mountScrollSpy();
    const row = root.querySelector<HTMLElement>("#row-b");
    if (!row) throw new Error("row-b is missing");
    row.hidden = true;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(root.querySelector('a[href="#h-a"]')?.getAttribute("aria-current")).toBe("location");
    expect(events.at(-1)?.detail).toEqual({ id: "h-a", label: "Alpha" });
  });

  it("clears aria-current from a link that was hidden after it was marked", async () => {
    const { root, events } = mountScrollSpy();
    const row = root.querySelector<HTMLElement>("#row-b");
    if (!row) throw new Error("row-b is missing");
    row.hidden = true;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(root.querySelector('a[href="#h-b"]')?.hasAttribute("aria-current")).toBe(false);
    expect(root.querySelectorAll("[aria-current]")).toHaveLength(1);
    expect(events.at(-1)?.detail).toEqual({ id: "h-a", label: "Alpha" });
  });
});

describe("bindRail hidden targets", () => {
  function mountWithPanel() {
    const panel = document.createElement("section");
    panel.id = "panel-s";
    panel.hidden = true;
    document.body.append(panel);
    const hiddenHeading = heading("h-s", -100);
    panel.append(hiddenHeading);
    let shown = false;
    vi.spyOn(hiddenHeading, "getClientRects").mockImplementation(
      () => (shown ? [rect(-100)] : []) as unknown as DOMRectList,
    );
    heading("h-a", 900);
    const root = document.createElement("nav");
    root.dataset.railDriver = "scrollspy";
    root.innerHTML = `<ul>
      <li data-rail-item><a href="#h-a">Alpha</a></li>
      <li data-rail-item><a href="#h-s">Sigma</a></li>
    </ul>`;
    document.body.append(root);
    disposers.push(bindRail(root));
    const showPanel = async () => {
      shown = true;
      panel.hidden = false;
      await new Promise((resolve) => setTimeout(resolve, 0));
    };
    return { root, panel, showPanel };
  }

  it("hides the items whose target is not rendered and marks the first rendered one", () => {
    const { root } = mountWithPanel();
    const alpha = root.querySelector<HTMLElement>('li:has(a[href="#h-a"])');
    const sigma = root.querySelector<HTMLElement>('li:has(a[href="#h-s"])');
    expect(sigma?.hidden).toBe(true);
    expect(alpha?.hidden).toBe(false);
    expect(root.querySelector('a[href="#h-a"]')?.getAttribute("aria-current")).toBe("location");
    expect(root.querySelector('a[href="#h-s"]')?.hasAttribute("aria-current")).toBe(false);
  });

  it("shows the items again and re-evaluates when the panel is shown", async () => {
    const { root, showPanel } = mountWithPanel();
    await showPanel();
    const sigma = root.querySelector<HTMLElement>('li:has(a[href="#h-s"])');
    expect(sigma?.hidden).toBe(false);
    expect(root.querySelector('a[href="#h-s"]')?.getAttribute("aria-current")).toBe("location");
    expect(root.querySelector('a[href="#h-a"]')?.hasAttribute("aria-current")).toBe(false);
  });
});

describe("bindRail toggles", () => {
  it("flips aria-expanded and the controlled list's hidden state on click", () => {
    const root = document.createElement("nav");
    root.dataset.railDriver = "static";
    root.innerHTML = `<button type="button" data-rail-toggle aria-expanded="false" aria-controls="sub"
      aria-label="Expand Guides" data-expand-label="Expand Guides" data-collapse-label="Collapse Guides">Guides</button>
      <ul id="sub" hidden><li>Install</li></ul>`;
    document.body.append(root);
    disposers.push(bindRail(root));

    const toggle = root.querySelector<HTMLButtonElement>("[data-rail-toggle]");
    const list = document.getElementById("sub");
    if (!toggle || !list) throw new Error("toggle or list is missing");

    toggle.click();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.getAttribute("aria-label")).toBe("Collapse Guides");
    expect(list.hidden).toBe(false);

    toggle.click();
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-label")).toBe("Expand Guides");
    expect(list.hidden).toBe(true);
  });

  it("keeps a text-named toggle without an aria-label while flipping its state", () => {
    const root = document.createElement("nav");
    root.dataset.railDriver = "static";
    root.innerHTML = `<button type="button" data-rail-toggle aria-expanded="false" aria-controls="sub"
      data-expand-label="Expand Guides" data-collapse-label="Collapse Guides"><span>Guides</span></button>
      <ul id="sub" hidden><li>Install</li></ul>`;
    document.body.append(root);
    disposers.push(bindRail(root));

    const toggle = root.querySelector<HTMLButtonElement>("[data-rail-toggle]");
    if (!toggle) throw new Error("toggle is missing");

    toggle.click();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.hasAttribute("aria-label")).toBe(false);
  });
});

describe("rail marker and route driver", () => {
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetParent");
  const box = (left: number, right: number, top: number, height: number) =>
    ({ left, right, top, height, bottom: top + height, width: right - left, x: left, y: top }) as DOMRect;

  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, "offsetParent", { get: () => document.body, configurable: true });
  });

  afterEach(() => {
    if (original) Object.defineProperty(HTMLElement.prototype, "offsetParent", original);
    else delete (HTMLElement.prototype as { offsetParent?: unknown }).offsetParent;
    vi.unstubAllGlobals();
  });

  function markedNav() {
    const root = document.createElement("nav");
    root.innerHTML = `<div data-rail-marker></div><a href="#x" aria-current="location">X</a>`;
    document.body.append(root);
    const marker = root.querySelector<HTMLElement>("[data-rail-marker]");
    const link = root.querySelector<HTMLElement>("a");
    if (!marker || !link) throw new Error("marker or link is missing");
    vi.spyOn(root, "getBoundingClientRect").mockReturnValue(box(0, 200, 10, 300));
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue(box(16, 180, 50, 24));
    return { root, marker, link };
  }

  it("places the marker over the current link", () => {
    const { root, marker } = markedNav();
    expect(placeRailMarker(root, marker)).toEqual({ x: 16, y: 40, height: 24 });
    expect(marker.style.transform).toBe("translate(16px, 40px)");
    expect(marker.style.height).toBe("24px");
    expect(marker.dataset.placed).toBe("");
  });

  it("clears the placed state when there is no link", () => {
    const { root, marker } = markedNav();
    placeRailMarker(root, marker);
    expect(placeRailMarker(root, marker, null)).toBeUndefined();
    expect(marker.dataset.placed).toBeUndefined();
  });

  it("places on mount, re-places on resize and enables glide after the first frame", async () => {
    let onResize: (() => void) | undefined;
    class FakeResizeObserver {
      constructor(callback: () => void) {
        onResize = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    const { root, marker, link } = markedNav();
    root.dataset.railDriver = "static";
    disposers.push(bindRail(root));
    expect(marker.dataset.placed).toBe("");
    expect(marker.dataset.glide).toBeUndefined();

    vi.spyOn(link, "getBoundingClientRect").mockReturnValue(box(16, 180, 90, 30));
    onResize?.();
    expect(marker.style.transform).toBe("translate(16px, 80px)");
    expect(marker.style.height).toBe("30px");

    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
    expect(marker.dataset.glide).toBe("");
  });

  it("scrolls the current page link into view on the route driver", () => {
    const root = document.createElement("nav");
    root.dataset.railDriver = "route";
    root.innerHTML = `<a href="/a">A</a><a href="/b" aria-current="page">B</a>`;
    document.body.append(root);
    const current = root.querySelector<HTMLAnchorElement>('[aria-current="page"]');
    if (!current) throw new Error("current link is missing");
    const scrollIntoView = vi.fn();
    current.scrollIntoView = scrollIntoView;
    disposers.push(bindRail(root));
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  });
});

describe("bindRail marker direction", () => {
  it("re-places the marker when the document direction changes", async () => {
    const root = document.createElement("div");
    root.innerHTML = `<span data-rail-marker></span><ul><li><a href="/b" aria-current="page">B</a></li></ul>`;
    document.body.append(root);
    const link = root.querySelector<HTMLAnchorElement>("a");
    const marker = root.querySelector<HTMLElement>("[data-rail-marker]");
    if (!link || !marker) throw new Error("fixture is missing");
    Object.defineProperty(link, "offsetParent", { value: root, configurable: true });
    vi.spyOn(root, "getBoundingClientRect").mockReturnValue({
      left: 0,
      right: 200,
      top: 10,
      height: 300,
      bottom: 310,
      width: 200,
      x: 0,
      y: 10,
    } as DOMRect);
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue({
      left: 16,
      right: 180,
      top: 50,
      height: 24,
      bottom: 74,
      width: 164,
      x: 16,
      y: 50,
    } as DOMRect);
    vi.spyOn(window, "getComputedStyle").mockImplementation(
      () => ({ direction: document.documentElement.dir === "rtl" ? "rtl" : "ltr" }) as CSSStyleDeclaration,
    );
    document.documentElement.dir = "ltr";
    disposers.push(bindRail(root));
    expect(marker.style.transform).toBe("translate(16px, 40px)");
    document.documentElement.dir = "rtl";
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(marker.style.transform).toBe("translate(-20px, 40px)");
    document.documentElement.removeAttribute("dir");
  });
});
