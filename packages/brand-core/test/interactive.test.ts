import { afterEach, describe, expect, it, vi } from "bun:test";
import {
  claimHotkey,
  isComposing,
  isEditableTarget,
  isIslandOwned,
  isInteractive,
  isModifiedClick,
  pageStep,
} from "../src/interactive";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

function rendered(el: Element): Element {
  vi.spyOn(el, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
  return el;
}

describe("isInteractive", () => {
  it("accepts a rendered element that is connected", () => {
    document.body.innerHTML = '<div id="a"></div>';
    expect(isInteractive(rendered(document.getElementById("a") as HTMLElement))).toBe(true);
  });

  it("rejects a missing or detached element", () => {
    const detached = document.createElement("div");
    expect(isInteractive(null)).toBe(false);
    expect(isInteractive(undefined)).toBe(false);
    expect(isInteractive(rendered(detached))).toBe(false);
  });

  it("rejects an element that has no layout box", () => {
    document.body.innerHTML = '<div id="a"></div>';
    const el = document.getElementById("a") as HTMLElement;
    vi.spyOn(el, "getClientRects").mockReturnValue([] as unknown as DOMRectList);
    expect(isInteractive(el)).toBe(false);
  });

  it("rejects an element inside an inert subtree", () => {
    document.body.innerHTML = '<section inert><div id="a"></div></section>';
    expect(isInteractive(rendered(document.getElementById("a") as HTMLElement))).toBe(false);
  });

  it("rejects an element inside a hidden subtree", () => {
    document.body.innerHTML = '<section hidden><div id="a"></div></section>';
    expect(isInteractive(rendered(document.getElementById("a") as HTMLElement))).toBe(false);
  });

  it("rejects an element inside a closed dialog, which has no layout box until it opens", () => {
    document.body.innerHTML = '<dialog><div id="a"></div></dialog>';
    const el = document.getElementById("a") as HTMLElement;
    vi.spyOn(el, "getClientRects").mockReturnValue([] as unknown as DOMRectList);
    expect(isInteractive(el)).toBe(false);
  });
});

describe("claimHotkey", () => {
  it("prevents the default and claims the key when the instance is interactive", () => {
    document.body.innerHTML = '<div id="a"></div>';
    const event = new KeyboardEvent("keydown", { key: "/", cancelable: true });
    expect(claimHotkey(event, rendered(document.getElementById("a") as HTMLElement))).toBe(true);
    expect(event.defaultPrevented).toBe(true);
  });

  it("leaves an event that another handler already claimed", () => {
    document.body.innerHTML = '<div id="a"></div>';
    const event = new KeyboardEvent("keydown", { key: "/", cancelable: true });
    event.preventDefault();
    expect(claimHotkey(event, rendered(document.getElementById("a") as HTMLElement))).toBe(false);
    expect(event.defaultPrevented).toBe(true);
  });

  it("claims the key from an anchor placed beside a closed dialog", () => {
    document.body.innerHTML = '<span id="a"></span><dialog><div id="d"></div></dialog>';
    const event = new KeyboardEvent("keydown", { key: "k", metaKey: true, cancelable: true });
    expect(claimHotkey(event, rendered(document.getElementById("a") as HTMLElement))).toBe(true);
    expect(event.defaultPrevented).toBe(true);
  });

  it("does not claim the key for an element inside a closed dialog", () => {
    document.body.innerHTML = '<dialog><div id="a"></div></dialog>';
    const el = document.getElementById("a") as HTMLElement;
    vi.spyOn(el, "getClientRects").mockReturnValue([] as unknown as DOMRectList);
    const event = new KeyboardEvent("keydown", { key: "/", cancelable: true });
    expect(claimHotkey(event, el)).toBe(false);
    expect(event.defaultPrevented).toBe(false);
  });

  it("does not claim the key for a hidden kit, and leaves the event alone", () => {
    document.body.innerHTML = '<section hidden><div id="a"></div></section>';
    const event = new KeyboardEvent("keydown", { key: "k", metaKey: true, cancelable: true });
    expect(claimHotkey(event, rendered(document.getElementById("a") as HTMLElement))).toBe(false);
    expect(claimHotkey(event, null)).toBe(false);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe("isIslandOwned", () => {
  it("is true inside an astro-island and false outside", () => {
    document.body.innerHTML = '<astro-island><div id="a"></div></astro-island><div id="b"></div>';
    expect(isIslandOwned(document.getElementById("a") as HTMLElement)).toBe(true);
    expect(isIslandOwned(document.getElementById("b") as HTMLElement)).toBe(false);
  });

  it("is false for a plain element that has no island ancestor", () => {
    document.body.innerHTML = '<main><div id="a"></div></main>';
    expect(isIslandOwned(document.getElementById("a") as HTMLElement)).toBe(false);
  });

  it("is false for Astro markup passed into an island as an astro-slot", () => {
    document.body.innerHTML = '<astro-island><astro-slot name="default"><div id="a"></div></astro-slot></astro-island>';
    expect(isIslandOwned(document.getElementById("a") as HTMLElement)).toBe(false);
  });

  it("is false for Astro markup passed into an island as an astro-static-slot", () => {
    document.body.innerHTML =
      '<astro-island><astro-static-slot name="default"><div id="a"></div></astro-static-slot></astro-island>';
    expect(isIslandOwned(document.getElementById("a") as HTMLElement)).toBe(false);
  });

  it("is true for an island nested inside a slot of another island", () => {
    document.body.innerHTML =
      '<astro-island id="outer"><astro-slot name="default"><astro-island id="inner"><div id="a"></div></astro-island></astro-slot></astro-island>';
    expect(isIslandOwned(document.getElementById("a") as HTMLElement)).toBe(true);
  });
});

describe("isEditableTarget", () => {
  it("is true for inputs, textareas, selects and contenteditable regions", () => {
    document.body.innerHTML =
      '<input id="i"><textarea id="t"></textarea><select id="s"></select><div contenteditable="true"><span id="c"></span></div><div contenteditable=""><span id="d"></span></div>';
    for (const id of ["i", "t", "s", "c", "d"]) {
      expect(isEditableTarget(document.getElementById(id))).toBe(true);
    }
  });

  it("is false for buttons, plain elements, contenteditable=false and null", () => {
    document.body.innerHTML =
      '<button id="b">x</button><div id="p"></div><div contenteditable="false"><span id="f"></span></div>';
    for (const id of ["b", "p", "f"]) {
      expect(isEditableTarget(document.getElementById(id))).toBe(false);
    }
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(window)).toBe(false);
  });
});

describe("isComposing", () => {
  it("is true while a composition runs and for the key that ends it in Safari", () => {
    expect(isComposing(new KeyboardEvent("keydown", { key: "Enter", isComposing: true }))).toBe(true);
    expect(isComposing(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229 }))).toBe(true);
    expect(isComposing(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13 }))).toBe(false);
  });
});

describe("isModifiedClick", () => {
  it("is true only while a modifier key is held", () => {
    for (const key of ["metaKey", "ctrlKey", "shiftKey", "altKey"])
      expect(isModifiedClick(new MouseEvent("click", { [key]: true }))).toBe(true);
    expect(isModifiedClick(new MouseEvent("click"))).toBe(false);
  });
});

describe("pageStep", () => {
  const range = { min: 0, max: 100, step: 1, largeStep: 10 };

  it("moves by largeStep in each direction", () => {
    expect(pageStep(40, range, 1)).toBe(50);
    expect(pageStep(40, range, -1)).toBe(30);
  });

  it("clamps at both ends", () => {
    expect(pageStep(95, range, 1)).toBe(100);
    expect(pageStep(5, range, -1)).toBe(0);
  });

  it("snaps to the step grid measured from min", () => {
    expect(pageStep(42, { min: 0, max: 100, step: 5, largeStep: 10 }, 1)).toBe(50);
    expect(pageStep(43, { min: 3, max: 100, step: 5, largeStep: 10 }, -1)).toBe(33);
  });

  it("uses a step of 1 when the step is not positive", () => {
    expect(pageStep(10, { min: 0, max: 100, step: 0, largeStep: 10 }, 1)).toBe(20);
  });
});
