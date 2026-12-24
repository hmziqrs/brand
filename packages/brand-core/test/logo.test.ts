import { describe, expect, it } from "bun:test";
import { FAMILY_MARK_SQUARE, INGOT_FLAT_MAX, ingotPoster, ingotStyle, ingotTone, paint } from "../src/logo";
import { shaderPosters } from "../shader-posters-lazy.js";

describe("FAMILY_MARK_SQUARE", () => {
  it("resolves directly to the canonical orange without depending on theme vars", () => {
    expect(FAMILY_MARK_SQUARE).toBe("oklch(0.72 0.165 52)");
    expect(paint(FAMILY_MARK_SQUARE)).toBe("oklch(0.72 0.165 52)");
  });
});

describe("ingotPoster", () => {
  it("picks the 480px file for small marks and the 960px file for large ones", () => {
    const poster = shaderPosters["copper-sweep"];
    for (const size of [24, 48, 56]) expect(ingotPoster(poster, size)).toContain("copper-sweep-480.webp");
    for (const size of [64, 120]) expect(ingotPoster(poster, size)).toContain("copper-sweep-960.webp");
  });

  it("keeps the large file when a poster has no small one", () => {
    expect(ingotPoster({ src: "/poster.webp" }, 24)).toBe("/poster.webp");
    expect(ingotPoster(undefined, 24)).toBeUndefined();
  });
});

describe("ingotStyle", () => {
  it("wears the flat tone and no image at 20px and under", () => {
    const small = ingotStyle("copper-sweep", "/poster.webp", INGOT_FLAT_MAX);
    expect(small.backgroundImage).not.toContain("url(");
    expect(small.backgroundColor).toBe(ingotTone("copper-sweep"));
    expect(small.boxShadow).toContain("inset");
  });

  it("wears the centered cover texture at 24px", () => {
    const mid = ingotStyle("copper-sweep", "/poster.webp", 24);
    expect(mid.backgroundImage).toContain('url("/poster.webp")');
    expect(mid.backgroundSize).toBe("100% 100%, cover");
    expect(mid.backgroundPosition).toBe("0 0, 50% 50%");
    expect(mid.backgroundColor).toBe(ingotTone("copper-sweep"));
    expect(mid.textShadow).toBeTruthy();
  });

  it("wears the texture above 24px", () => {
    const big = ingotStyle("copper-sweep", "/poster.webp", 32);
    expect(big.backgroundImage).toContain('url("/poster.webp")');
    expect(big.backgroundSize).toBe("100% 100%, auto 182%");
  });

  it("falls back to a flat tone when there is no poster", () => {
    const flat = ingotStyle("unknown", undefined, 48);
    expect(flat.backgroundImage).not.toContain("url(");
    expect(flat.backgroundColor).toBe(ingotTone("unknown"));
  });
});
