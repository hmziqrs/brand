import { readFileSync } from "node:fs";
import { describe, expect, it } from "bun:test";
import { typeSizes } from "../src/recipes";

describe("typeSizes", () => {
  it("names every font size theme.css adds, and only those", () => {
    const css = ["../palette.css", "../system.css"]
      .map((file) => readFileSync(new URL(file, import.meta.url), "utf8"))
      .join("\n");
    const names = [...css.matchAll(/--text-([a-z0-9]+):/g)].map((m) => m[1] ?? "").filter((n) => n !== "color");
    expect([...new Set(names)].toSorted()).toEqual([...typeSizes].toSorted());
  });
});
