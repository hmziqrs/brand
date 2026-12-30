import { PassThrough } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import { describe, expect, it } from "bun:test";
import { brandTextures, materialInSource, missingTextures, textureFiles, type BrandVitePlugin } from "../src/vite";
import { shaderLooks } from "../src/shaders/catalog";
import { shaderLookIds } from "../src/shaders/look-ids";

type Middleware = (req: IncomingMessage, res: ServerResponse, next: (error?: unknown) => void) => void;

const texture = textureFiles()[0] ?? "";

function middlewareOf(plugin: BrandVitePlugin): Middleware {
  let handler: Middleware | undefined;
  plugin.configureServer?.({
    config: { base: "/", logger: { warn() {} } },
    middlewares: {
      use(use) {
        handler = use;
      },
    },
  });
  if (!handler) throw new Error("brandTextures registered no middleware");
  return handler;
}

function request(
  plugin: BrandVitePlugin,
  url: string,
): Promise<{ status: number; type: string | undefined; bytes: number; passed: boolean }> {
  const handle = middlewareOf(plugin);
  const headers: Record<string, string> = {};
  const res = Object.assign(new PassThrough(), { statusCode: 200, headers });
  const setHeader = (name: string, value: string) => {
    res.headers[name.toLowerCase()] = value;
  };
  return new Promise((resolve) => {
    let bytes = 0;
    res.on("data", (chunk: Buffer) => (bytes += chunk.length));
    res.on("end", () => resolve({ status: res.statusCode, type: res.headers["content-type"], bytes, passed: false }));
    handle({ url } as IncomingMessage, Object.assign(res, { setHeader }) as unknown as ServerResponse, () =>
      resolve({ status: 0, type: undefined, bytes: 0, passed: true }),
    );
  });
}

function emitted(plugin: BrandVitePlugin): string[] {
  const names: string[] = [];
  plugin.generateBundle?.call({
    warn() {},
    error(message: string): never {
      throw new Error(message);
    },
    emitFile(file) {
      names.push(file.fileName);
      return file.fileName;
    },
  });
  return names;
}

describe("brandTextures", () => {
  it("has textures to serve", () => {
    expect(texture).toMatch(/\.webp$/);
  });

  it("names the textures a page uses that are not installed", () => {
    const html = '<i style="background:url(/_brand/textures/copper-sweep-480.webp)"></i>';
    expect(missingTextures(html)).toEqual([]);
    expect(missingTextures(html, undefined, [])).toEqual(["copper-sweep-480.webp"]);
  });

  it("finds the material a site or component uses", () => {
    const family = (id: string, rest = "") =>
      `import { hmziq } from "@hmziqrs/brand-core/presets/hmziq";\ndefineSite({ preset: hmziq, id: "${id}"${rest} });`;
    expect(materialInSource('defineSite({ id: "example", material: "white-sweep" })')).toBe("white-sweep");
    expect(materialInSource('<ShaderMaterial wash preset="copper-sweep" />')).toBe("copper-sweep");
    expect(materialInSource(family("freeoxide"))).toBe("copper-sweep");
    expect(materialInSource(family("freeoxide", ", material: null"))).toBeUndefined();
    expect(materialInSource(family("hmziq"))).toBeUndefined();
    expect(materialInSource('defineSite({ id: "example", name: "copper-sweep" })')).toBeUndefined();
    expect(materialInSource('<Tabs preset="compact" />')).toBeUndefined();
  });

  it("serves a texture under a custom path in dev", async () => {
    const plugin = brandTextures({ path: "assets/tex/" });
    const served = await request(plugin, `/assets/tex/${texture}`);
    expect(served.status).toBe(200);
    expect(served.type).toBe("image/webp");
    expect(served.bytes).toBeGreaterThan(0);
    expect((await request(plugin, `/_brand/textures/${texture}`)).passed).toBe(true);
  });

  it("emits textures under a custom path", () => {
    const names = emitted(brandTextures({ path: "/assets/tex", emit: [texture] }));
    expect(names).toEqual([`assets/tex/${texture}`]);
  });

  it("defines the custom path for client code", () => {
    expect(brandTextures({ path: "assets/tex/" }).config?.().define).toEqual({
      __BRAND_TEXTURES_PATH__: JSON.stringify("assets/tex/"),
    });
  });

  it("versions every texture URL, which is what lets the folder be cached forever", async () => {
    const { shaderPosters } = await import("../shader-posters-lazy.js");
    const urls = Object.values(shaderPosters).flatMap(({ src, small, srcset }) => [
      src,
      small ?? src,
      ...srcset.split(", ").map((entry) => entry.split(" ")[0] ?? ""),
    ]);
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.filter((url) => !/\?v=[0-9a-f]{10}$/.test(url))).toEqual([]);
  });

  it("keeps shaderLookIds in sync with shaderLooks", () => {
    expect([...shaderLookIds].toSorted()).toEqual(shaderLooks.map((look) => look.id).toSorted());
  });

  it("keeps _brand/textures/ when no path is given", async () => {
    const plugin = brandTextures({ emit: [texture] });
    expect((await request(plugin, `/_brand/textures/${texture}`)).status).toBe(200);
    expect((await request(plugin, "/_brand/textures/nope.webp")).status).toBe(404);
    expect(emitted(plugin)).toEqual([`_brand/textures/${texture}`]);
  });
});
