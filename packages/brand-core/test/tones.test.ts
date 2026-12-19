import { describe, expect, it } from "bun:test";
import { categoryTones, softTone, solidTone, tagSurface, toneFor, type CategoryTone } from "../src/tones.ts";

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

describe("tagSurface", () => {
  it("keeps the soft look by default, tinted by tone when one is given", () => {
    expect(tagSurface()).toBe("bg-secondary text-secondary-foreground");
    expect(tagSurface("soft")).toBe("bg-secondary text-secondary-foreground");
    expect(tagSurface("soft", "green")).toBe(softTone.green);
  });

  it("gives solid the stock Badge default without a tone and the tone's fill with one", () => {
    expect(tagSurface("solid")).toBe("bg-primary text-primary-foreground");
    expect(tagSurface("solid", "success")).toBe(solidTone.success);
  });

  it("gives outline the stock Badge outline without a tone and the tone's ink with one", () => {
    expect(tagSurface("outline")).toBe("border border-border text-foreground");
    expect(tagSurface("outline", "info")).toBe("border border-current text-info");
  });

  it("fills every tone in solid with a literal class pair the scanner can see", () => {
    expect(solidTone).toEqual({
      red: "bg-red text-background",
      orange: "bg-orange text-on-orange",
      brand: "bg-brand text-on-brand",
      yellow: "bg-yellow text-background",
      green: "bg-green text-background",
      teal: "bg-teal text-background",
      blue: "bg-blue text-background",
      purple: "bg-purple text-background",
      pink: "bg-pink text-background",
      success: "bg-success text-background",
      warning: "bg-warning text-background",
      info: "bg-info text-background",
      destructive: "bg-destructive text-background",
    });
  });
});
