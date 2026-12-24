import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import SearchModal from "./search-modal.svelte";

const results = [
  { id: "install", title: "Install", href: "/docs/install/" },
  { id: "theme", title: "Theme", href: "/docs/theme/" },
  { id: "release", title: "Release", href: "/docs/release/" },
];

let assign: ReturnType<typeof spyOn>;
let scrolled: (string | null)[] = [];
const scrollIntoView = Object.getOwnPropertyDescriptor(Element.prototype, "scrollIntoView");

beforeEach(() => {
  assign = spyOn(window.location, "assign").mockImplementation(() => {});
  scrolled = [];
  Object.defineProperty(Element.prototype, "scrollIntoView", {
    configurable: true,
    value(this: Element, options: ScrollIntoViewOptions) {
      expect(options).toEqual({ block: "nearest" });
      scrolled.push(this.getAttribute("data-value"));
    },
  });
});

afterEach(() => {
  cleanup();
  assign.mockRestore();
  if (scrollIntoView) Object.defineProperty(Element.prototype, "scrollIntoView", scrollIntoView);
  else Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

describe("SearchModal", () => {
  test("scrolls the highlighted result into view as the arrow keys move it", async () => {
    render(SearchModal, { open: true, results });
    const input = screen.getByRole("combobox");
    await fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(scrolled.at(-1)).toBe("theme");
    await fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(scrolled.at(-1)).toBe("release");
    await fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(scrolled.at(-1)).toBe("install");
  });

  test("ignores the Enter that ends an IME composition", async () => {
    render(SearchModal, { open: true, results });
    const input = screen.getByRole("combobox");
    await fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    await fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    expect(assign).not.toHaveBeenCalled();

    await fireEvent.keyDown(input, { key: "Enter" });
    expect(assign).toHaveBeenCalledWith("/docs/install/");
  });
});
