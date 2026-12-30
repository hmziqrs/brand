import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "bun:test";
import { kitSrc } from "../integration/paths.ts";

const source = readFileSync(join(kitSrc, "components/shader-material.astro"), "utf8");
const script = /<script[^>]*>([\s\S]*?)<\/script>/.exec(source)?.[1] ?? "";

type Found = { path: string; kind: string };

describe("shader-material client script", () => {
  it("downloads the shader runtime only when an element needs it", () => {
    const imports = new Bun.Transpiler({ loader: "ts" }).scanImports(script) as Found[];
    const shaderImports = imports.filter((found) => found.path.includes("/shaders/"));
    expect(shaderImports).toEqual([{ path: "@hmziqrs/brand-core/shaders/mount", kind: "dynamic-import" }]);
  });
});
