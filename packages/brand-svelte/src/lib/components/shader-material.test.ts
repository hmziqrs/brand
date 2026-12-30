import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, waitFor } from "@testing-library/svelte";
import { afterEach, describe, expect, test } from "bun:test";
import ShaderMaterial from "./shader-material.svelte";

const source = readFileSync(join(import.meta.dir, "shader-material.svelte"), "utf8");
const script = /<script[^>]*>([\s\S]*?)<\/script>/.exec(source)?.[1] ?? "";

afterEach(cleanup);

const rootOf = (container: HTMLElement) => container.querySelector<HTMLElement>("[data-slot='shader-material']");

describe("ShaderMaterial", () => {
  test("imports the shader runtime only when an element needs it", () => {
    const kinds = new Bun.Transpiler({ loader: "ts" })
      .scanImports(script)
      .filter((found) => /\/shaders\/(mount|catalog)$/.test(found.path))
      .map((found) => found.kind);
    expect(new Set(kinds)).toEqual(new Set(["dynamic-import"]));
  });

  test("mounts a live shader once its runtime has loaded", async () => {
    const { container } = render(ShaderMaterial, { preset: "copper-sweep" });
    await waitFor(() => expect(rootOf(container)?.dataset.imageMessage).toBeTruthy());
  });

  test("draws the poster of the chosen look without mounting in image mode", () => {
    const { container } = render(ShaderMaterial, { preset: "copper-sweep", rendering: "image" });
    expect(container.querySelector("img")?.getAttribute("src")).toContain("copper-sweep-960.webp");
    expect(rootOf(container)?.dataset.posterPreset).toBe("copper-sweep");
    expect(rootOf(container)?.dataset.imageMessage).toBeUndefined();
  });
});
