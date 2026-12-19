import { afterEach, describe, expect, it, vi } from "bun:test";
import { TAB_STRIP_CHANGE_EVENT, bindTabStrip, tabStripKey } from "../src/tab-strip";

const disposers: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

function items(count: number): HTMLElement[] {
  return Array.from({ length: count }, () => document.createElement("button"));
}

function key(name: string): KeyboardEvent {
  return new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
}

describe("tabStripKey", () => {
  const three = items(3);

  it("moves forward with ArrowRight and back with ArrowLeft in LTR", () => {
    expect(tabStripKey(key("ArrowRight"), three, 0, false)).toBe(1);
    expect(tabStripKey(key("ArrowLeft"), three, 1, false)).toBe(0);
  });

  it("swaps the arrows in RTL", () => {
    expect(tabStripKey(key("ArrowRight"), three, 0, true)).toBe(2);
    expect(tabStripKey(key("ArrowLeft"), three, 2, true)).toBe(0);
  });

  it("wraps at both ends", () => {
    expect(tabStripKey(key("ArrowRight"), three, 2, false)).toBe(0);
    expect(tabStripKey(key("ArrowLeft"), three, 0, false)).toBe(2);
  });

  it("jumps to the first and last item with Home and End", () => {
    expect(tabStripKey(key("Home"), three, 2, false)).toBe(0);
    expect(tabStripKey(key("End"), three, 0, true)).toBe(2);
  });

  it("skips disabled items", () => {
    const list = items(4);
    list[1]?.setAttribute("disabled", "");
    list[2]?.setAttribute("aria-disabled", "true");
    expect(tabStripKey(key("ArrowRight"), list, 0, false)).toBe(3);
    expect(tabStripKey(key("End"), list, 0, false)).toBe(3);
    list[3]?.setAttribute("disabled", "");
    expect(tabStripKey(key("End"), list, 0, false)).toBe(0);
    expect(tabStripKey(key("Home"), list, 3, false)).toBe(0);
  });

  it("ignores other keys and an unknown current item", () => {
    expect(tabStripKey(key("Enter"), three, 0, false)).toBeUndefined();
    expect(tabStripKey(key("ArrowRight"), three, -1, false)).toBeUndefined();
    expect(tabStripKey(key("Home"), [], 0, false)).toBeUndefined();
  });
});

function pressedStrip() {
  const root = document.createElement("div");
  root.dataset.tabStripDriver = "pressed";
  root.innerHTML = `
    <button type="button" data-slot="tab-strip-item" data-value="a" aria-pressed="true">A</button>
    <button type="button" data-slot="tab-strip-item" data-value="b" aria-pressed="false">B</button>
    <button type="button" data-slot="tab-strip-item" data-value="c" aria-pressed="false">C</button>`;
  document.body.append(root);
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-slot='tab-strip-item']")];
  const events: CustomEvent[] = [];
  root.addEventListener(TAB_STRIP_CHANGE_EVENT, (event) => events.push(event as CustomEvent));
  disposers.push(bindTabStrip(root));
  return { root, buttons, events };
}

describe("bindTabStrip pressed driver", () => {
  it("treats Enter and Space on a non-button item as a click", () => {
    const root = document.createElement("div");
    root.dataset.tabStripDriver = "pressed";
    root.innerHTML = `<div role="button" tabindex="0" data-slot="tab-strip-item" data-value="x" aria-pressed="false">X</div>`;
    document.body.append(root);
    const item = root.querySelector<HTMLElement>("[data-slot='tab-strip-item']");
    disposers.push(bindTabStrip(root));
    item?.dispatchEvent(key("Enter"));
    expect(item?.getAttribute("aria-pressed")).toBe("true");
    item?.dispatchEvent(key(" "));
    expect(root.dataset.value).toBe("x");
  });

  it("flips aria-pressed to the clicked item and fires the change event", () => {
    const { root, buttons, events } = pressedStrip();
    buttons[1]?.click();
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "true", "false"]);
    expect(root.dataset.value).toBe("b");
    expect(events).toHaveLength(1);
    expect(events[0]?.detail).toEqual({ value: "b" });
    expect(events[0]?.bubbles).toBe(true);
  });

  it("leaves arrow keys alone so every item stays in the normal tab order", () => {
    const { root, buttons, events } = pressedStrip();
    buttons[0]?.focus();
    root.querySelector<HTMLElement>("[data-value='a']")?.dispatchEvent(key("ArrowRight"));
    expect<Element | null>(document.activeElement).toBe(buttons[0] ?? null);
    expect(buttons[0]?.getAttribute("aria-pressed")).toBe("true");
    expect(events).toHaveLength(0);
  });

  it("keeps every pressed-driver item in the tab order", () => {
    const { buttons } = pressedStrip();
    expect(buttons.map((b) => b.tabIndex)).toEqual([0, 0, 0]);
    buttons[2]?.click();
    expect(buttons.map((b) => b.tabIndex)).toEqual([0, 0, 0]);
  });
});

describe("bindTabStrip panel driver", () => {
  function panelStrip() {
    const root = document.createElement("div");
    root.dataset.tabStripDriver = "panel";
    root.innerHTML = `
      <div role="tablist">
        <button type="button" role="tab" data-slot="tab-strip-item" data-value="one" aria-selected="true" aria-controls="p-one">One</button>
        <button type="button" role="tab" data-slot="tab-strip-item" data-value="two" aria-selected="false" aria-controls="p-two">Two</button>
        <button type="button" role="tab" data-slot="tab-strip-item" data-value="three" aria-selected="false" aria-controls="p-three">Three</button>
      </div>
      <div role="tabpanel" id="p-one">first</div>
      <div role="tabpanel" id="p-two" hidden>second</div>
      <div role="tabpanel" id="p-three" hidden>third</div>`;
    document.body.append(root);
    const tabs = [...root.querySelectorAll<HTMLButtonElement>("[role='tab']")];
    const panels = ["p-one", "p-two", "p-three"].map((id) => document.getElementById(id));
    const events: CustomEvent[] = [];
    root.addEventListener(TAB_STRIP_CHANGE_EVENT, (event) => events.push(event as CustomEvent));
    disposers.push(bindTabStrip(root));
    return { root, tabs, panels, events };
  }

  it("shows the panel of the clicked tab and hides the others", () => {
    const { root, tabs, panels, events } = panelStrip();
    tabs[1]?.click();
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["false", "true", "false"]);
    expect(tabs.map((t) => t.tabIndex)).toEqual([-1, 0, -1]);
    expect(panels.map((p) => p?.hidden)).toEqual([true, false, true]);
    expect(root.dataset.value).toBe("two");
    expect(events.at(-1)?.detail).toEqual({ value: "two" });
  });

  it("selects the next tab and its panel on ArrowRight", () => {
    const { tabs, panels } = panelStrip();
    tabs[0]?.focus();
    tabs[0]?.dispatchEvent(key("ArrowRight"));
    expect<Element | null>(document.activeElement).toBe(tabs[1] ?? null);
    expect(tabs[1]?.getAttribute("aria-selected")).toBe("true");
    expect(panels.map((p) => p?.hidden)).toEqual([true, false, true]);
  });

  it("opens the panel that matches the server-rendered value on mount", () => {
    const root = document.createElement("div");
    root.dataset.tabStripDriver = "panel";
    root.dataset.value = "b";
    root.innerHTML = `
      <button type="button" data-slot="tab-strip-item" data-value="a" aria-controls="pa">A</button>
      <button type="button" data-slot="tab-strip-item" data-value="b" aria-controls="pb">B</button>
      <div id="pa"></div><div id="pb" hidden></div>`;
    document.body.append(root);
    disposers.push(bindTabStrip(root));
    const [a, b] = [...root.querySelectorAll<HTMLElement>("[data-slot='tab-strip-item']")];
    expect(a?.getAttribute("aria-selected")).toBe("false");
    expect(b?.getAttribute("aria-selected")).toBe("true");
    expect(document.getElementById("pa")?.hidden).toBe(true);
    expect(document.getElementById("pb")?.hidden).toBe(false);
  });
});

describe("bindTabStrip route driver", () => {
  it("only moves keyboard focus between links", () => {
    const root = document.createElement("nav");
    root.dataset.tabStripDriver = "route";
    root.innerHTML = `
      <a href="/a" data-slot="tab-strip-item" aria-current="page">A</a>
      <a href="/b" data-slot="tab-strip-item">B</a>`;
    document.body.append(root);
    const [a, b] = [...root.querySelectorAll<HTMLAnchorElement>("a")];
    const events: Event[] = [];
    root.addEventListener(TAB_STRIP_CHANGE_EVENT, (event) => events.push(event));
    disposers.push(bindTabStrip(root));
    a?.focus();
    a?.dispatchEvent(key("End"));
    expect<Element | null>(document.activeElement).toBe(b ?? null);
    a?.click();
    expect(root.dataset.value).toBeUndefined();
    expect(events).toHaveLength(0);
  });
});

describe("bindTabStrip disposal", () => {
  it("stops reacting to clicks after dispose", () => {
    const root = document.createElement("div");
    root.dataset.tabStripDriver = "pressed";
    root.innerHTML = `<button type="button" data-slot="tab-strip-item" data-value="x" aria-pressed="false">X</button>`;
    document.body.append(root);
    const dispose = bindTabStrip(root);
    dispose();
    root.querySelector<HTMLButtonElement>("button")?.click();
    expect(root.querySelector("button")?.getAttribute("aria-pressed")).toBe("false");
    expect(root.dataset.value).toBeUndefined();
  });
});

describe("bindTabStrip nested strips", () => {
  function nested() {
    const outer = document.createElement("div");
    outer.dataset.tabStripDriver = "panel";
    outer.innerHTML = `
      <div role="tablist">
        <button type="button" role="tab" data-slot="tab-strip-item" data-value="one" aria-selected="true" aria-controls="np-one">One</button>
        <button type="button" role="tab" data-slot="tab-strip-item" data-value="two" aria-selected="false" aria-controls="np-two">Two</button>
      </div>
      <div role="tabpanel" id="np-one"><div data-tab-strip-driver="pressed" id="inner">
        <button type="button" data-slot="tab-strip-item" data-value="x" aria-pressed="true">X</button>
        <button type="button" data-slot="tab-strip-item" data-value="y" aria-pressed="false">Y</button>
      </div></div>
      <div role="tabpanel" id="np-two" hidden>second</div>`;
    document.body.append(outer);
    const inner = outer.querySelector<HTMLElement>("#inner") ?? document.createElement("div");
    const innerButtons = Array.from(inner.querySelectorAll<HTMLButtonElement>("button"));
    const outerTabs = Array.from(outer.querySelectorAll<HTMLButtonElement>("[role='tab']"));
    disposers.push(bindTabStrip(outer));
    disposers.push(bindTabStrip(inner));
    return { outer, innerButtons, outerTabs };
  }

  function pressedStates(buttons: HTMLButtonElement[]): (string | null)[] {
    return buttons.map((button) => button.getAttribute("aria-pressed"));
  }

  function selectedStates(tabs: HTMLButtonElement[]): (string | null)[] {
    return tabs.map((tab) => tab.getAttribute("aria-selected"));
  }

  it("keeps the outer panel selection when a nested pressed button is clicked", () => {
    const { outer, innerButtons, outerTabs } = nested();
    innerButtons[1]?.click();
    expect(selectedStates(outerTabs)).toEqual(["true", "false"]);
    expect(outer.dataset.value).toBe("one");
    expect(pressedStates(innerButtons)).toEqual(["false", "true"]);
  });

  it("does not let arrow keys in a nested strip move the outer selection", () => {
    const { innerButtons, outerTabs } = nested();
    outerTabs[0]?.focus();
    innerButtons[0]?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
    );
    expect(selectedStates(outerTabs)).toEqual(["true", "false"]);
    expect<Element | null>(document.activeElement).toBe(outerTabs[0] ?? null);
  });

  it("does not let clicks on the outer tabs change a nested strip", () => {
    const { outer, innerButtons, outerTabs } = nested();
    outerTabs[1]?.click();
    expect(selectedStates(outerTabs)).toEqual(["false", "true"]);
    expect(outer.dataset.value).toBe("two");
    expect(pressedStates(innerButtons)).toEqual(["true", "false"]);
  });
});
