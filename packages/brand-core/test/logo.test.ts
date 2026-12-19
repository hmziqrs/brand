import { describe, expect, it } from "bun:test";
import { INGOT_FLAT_MAX, ingotStyle, ingotTone } from "../src/logo";

describe("ingotStyle", () => {
  it("wears the flat tone and no image at 24px and under", () => {
    const small = ingotStyle("copper-sweep", "/poster.webp", INGOT_FLAT_MAX);
    expect(small.backgroundImage).not.toContain("url(");
    expect(small.backgroundColor).toBe(ingotTone("copper-sweep"));
    expect(small.boxShadow).toContain("inset");
  });

  it("wears the texture above 24px", () => {
    const big = ingotStyle("copper-sweep", "/poster.webp", 32);
    expect(big.backgroundImage).toContain('url("/poster.webp")');
  });

  it("falls back to a flat tone when there is no poster", () => {
    expect(ingotStyle("unknown", undefined, 48).backgroundImage).not.toContain("url(");
  });
});
