import { readFileSync } from "node:fs";
import { describe, expect, it } from "bun:test";
import { tabStrip, tabStripItem, typeSizes } from "../src/recipes";

describe("typeSizes", () => {
  it("names every font size theme.css adds, and only those", () => {
    const css = ["../palette.css", "../system.css"]
      .map((file) => readFileSync(new URL(file, import.meta.url), "utf8"))
      .join("\n");
    const names = [...css.matchAll(/--text-([a-z0-9]+):/g)].map((m) => m[1] ?? "").filter((n) => n !== "color");
    expect([...new Set(names)].toSorted()).toEqual([...typeSizes].toSorted());
  });
});

describe("tabStrip", () => {
  it("never causes vertical overflow or visible scrollbars", () => {
    expect(tabStrip.line).toContain("overflow-y-hidden");
    expect(tabStrip.line).toContain("scrollbar-none");
    expect(tabStrip.segmented).toContain("overflow-y-hidden");
    expect(tabStrip.segmented).toContain("scrollbar-none");
    expect(tabStripItem.line).not.toContain("-mb-px");
  });
});
