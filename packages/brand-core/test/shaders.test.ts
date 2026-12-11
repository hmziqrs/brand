import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  carbonLooks,
  normalizeShaderRecipe,
  shaderLooks,
  shaderRecipeDocument,
  shaderUniforms,
  weaveDefaults,
} from "../src/shaders/catalog.js";

const must = <T>(value: T | null | undefined): T => {
  if (value == null) throw new Error("Missing test value");
  return value;
};

describe("shader recipe imports", () => {
  it("merges partial settings and clamps numeric fields without changing their source", () => {
    const current = structuredClone(must(shaderLooks[3]));
    const before = structuredClone(current);
    const next = normalizeShaderRecipe({ a: { scale: 900, seed: -7 }, mix: -0.5, blend: 2.7 }, current);
    expect(next.a.scale).toBe(4);
    expect(next.a.seed).toBe(0);
    expect(next.mix).toBe(0);
    expect(next.blend).toBe(3);
    expect(next.a.mode).toBe(current.a.mode);
    expect(next.b).toEqual(current.b);
    expect(next.palette).toEqual(current.palette);
    expect(current).toEqual(before);
  });

  it("rejects malformed settings atomically", () => {
    for (const patch of [
      { mix: NaN },
      { a: null },
      { palette: ["invalid", "invalid", "invalid"] },
      { schema: "other", recipe: {} },
      { speed: "2" },
      { unrelated: true },
    ]) {
      expect(() => normalizeShaderRecipe(patch)).toThrow();
    }
  });

  it("accepts reactive recipe views without retaining mutable layer references", () => {
    const base = must(shaderLooks[0]);
    const view = new Proxy(base, {});
    const next = normalizeShaderRecipe({ mix: 0.5 }, view);
    const doc = shaderRecipeDocument(view);
    expect(next.mix).toBe(0.5);
    expect(doc.recipe).toEqual(base);
    expect(next.a).not.toBe(base.a);
    expect(doc.recipe.palette).not.toBe(base.palette);
  });

  it("round-trips every original recipe and preserves the uniform layout", () => {
    expect(shaderLooks).toHaveLength(44);
    for (const look of shaderLooks) {
      const doc = shaderRecipeDocument(look, 960, 600);
      expect(normalizeShaderRecipe(doc)).toEqual(look);
      const floats = shaderUniforms(look, 960, 600, 2, 0.5);
      expect(floats.byteLength).toBe(256);
      expect(Array.from(floats.slice(0, 4))).toEqual([960, 600, look.time, 2]);
      expect(floats[27]).toBe(0.5);
      expect(floats[32]).toBe(look.a.mode);
      expect(floats[44]).toBe(look.b.mode);
      expect(Array.from(floats.slice(56))).toEqual(Array(8).fill(0));
    }
  });

  it("keeps carbon weave settings optional, clamped and in the reserved uniforms", () => {
    const twill = must(shaderLooks.find((look) => look.id === "carbon-twill"));
    expect(normalizeShaderRecipe({ zoom: 1 }, twill).weave).toBeUndefined();
    const next = normalizeShaderRecipe({ weave: { flat: 3, over: 0.5, filaments: -40 } }, twill);
    expect(next.weave).toEqual({ ...weaveDefaults, flat: 1, over: 0.5, filaments: -10 });
    expect(normalizeShaderRecipe({ weave: { under: 0.2 } }, next).weave).toEqual({ ...next.weave, under: 0.2 });
    expect(() => normalizeShaderRecipe({ weave: { over: "1" } }, twill)).toThrow();
    expect(normalizeShaderRecipe(shaderRecipeDocument(next))).toEqual(next);
    const floats = shaderUniforms(next, 960, 600);
    expect(Array.from(floats.slice(56, 60))).toEqual([1, 0.5, 0, 0]);
    expect(floats[61]).toBe(-10);
    for (const look of carbonLooks) {
      expect(look.a.mode).toBe(20);
      expect(normalizeShaderRecipe(shaderRecipeDocument(look))).toEqual(look);
    }
    expect(carbonLooks.map((look) => look.id)).toEqual([
      "carbon-twill",
      "carbon-flat-dark",
      "carbon-flat-mid",
      "carbon-flat-light",
    ]);
  });

  it("ships responsive poster files for every preset and the PNG example", () => {
    const core = new URL("../", import.meta.url);
    const manifest = readFileSync(new URL("shader-posters.js", core), "utf8");
    for (const look of shaderLooks) {
      expect(manifest).toContain(`'${look.id}':`);
      for (const width of [480, 960])
        expect(existsSync(new URL(`shader-textures/${look.id}-${width}.webp`, core))).toBe(true);
    }
    expect(existsSync(new URL("shader-textures/oxide-bloom.png", core))).toBe(true);
  });

  it("detects drift in generated poster outputs", () => {
    const root = new URL("../../../", import.meta.url);
    const manifest: { presetIds: string[]; generatedFiles: { path: string; sha256: string }[] } = JSON.parse(
      readFileSync(new URL("packages/brand-core/shader-posters-manifest.json", root), "utf8"),
    );
    const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
    expect(manifest.presetIds).toEqual(shaderLooks.map((look) => look.id));
    expect(manifest.generatedFiles).toHaveLength(shaderLooks.length * 2 + 3);
    for (const output of manifest.generatedFiles) {
      expect(hash(readFileSync(new URL(output.path, root)))).toBe(output.sha256);
    }
  });
});
