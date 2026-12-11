import { describe, expect, it } from "vitest";
import { categoryTones, toneFor, type CategoryTone } from "../src/tones";

describe("toneFor", () => {
  it("gives a name the same tone every time, whatever its case", () => {
    expect(toneFor("Rust")).toBe(toneFor("Rust"));
    expect(toneFor("Rust")).toBe(toneFor("rust"));
    expect(toneFor(" rust ")).toBe(toneFor("rust"));
  });

  it("stays inside the category tones, never a status hue", () => {
    const names = ["rust", "web", "ai", "tooling", "design", "notes", "linux", "astro", "svelte", "react", "", "日本"];
    for (const name of names) expect(categoryTones).toContain(toneFor(name));
    const used = new Set(names.map((n) => toneFor(n)));
    expect(used.size).toBeGreaterThan(1);
  });

  it("stays inside a site's own palette", () => {
    const palette: CategoryTone[] = ["pink"];
    expect(toneFor("rust", palette)).toBe("pink");
    expect(categoryTones).toContain(toneFor("rust", []));
  });
});
