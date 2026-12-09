import { describe, expect, it } from "bun:test";
import { typeSizes } from "@hmziqrs/brand-core/recipes";
import { cn } from "../src/utils.ts";

describe("cn", () => {
  it("keeps a named type size next to a text color", () => {
    for (const size of typeSizes) {
      expect(cn(`text-${size} font-medium`, "text-foreground")).toBe(`text-${size} font-medium text-foreground`);
      expect(cn("text-primary", `text-${size}`)).toBe(`text-primary text-${size}`);
    }
  });

  it("still lets a later size win over an earlier one", () => {
    expect(cn("text-display", "text-sm")).toBe("text-sm");
    expect(cn("text-lg", "text-title")).toBe("text-title");
    expect(cn("text-section", "text-headline")).toBe("text-headline");
  });

  it("still merges colors and plain utilities", () => {
    expect(cn("text-primary", "text-muted-foreground")).toBe("text-muted-foreground");
    expect(cn("px-2 py-1", false, { "px-4": true })).toBe("py-1 px-4");
  });
});
