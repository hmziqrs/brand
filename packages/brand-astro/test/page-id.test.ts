import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { createRequire } from "node:module";
import { join } from "node:path";
import { experimental_AstroContainer } from "astro/container";
import { getViteConfig } from "astro/config";
import brand from "../integration/index.ts";
import { kitRoot } from "../integration/paths.ts";
import { pageId } from "../src/utils.ts";

type Server = { ssrLoadModule(file: string): Promise<Record<string, unknown>>; close(): Promise<void> };
type Vite = { createServer(config: Record<string, unknown>): Promise<Server> };
type Container = Awaited<ReturnType<typeof experimental_AstroContainer.create>>;
type Piece = Parameters<Container["renderToString"]>[0];

const kitRequire = createRequire(join(kitRoot, "package.json"));
let server: Server | null = null;
let container: Container | null = null;

beforeAll(async () => {
  const vite = (await import(createRequire(kitRequire.resolve("astro/package.json")).resolve("vite"))) as Vite;
  const config = (await getViteConfig({ logLevel: "silent" }, { root: kitRoot, logLevel: "silent", integrations: [brand({ check: false })] })({ command: "serve", mode: "test" })) as Record<string, unknown>;
  server = await vite.createServer({ ...config, configFile: false, logLevel: "silent", optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: "custom" });
  container = await experimental_AstroContainer.create();
});
afterAll(async () => {
  await server?.close();
});

async function render(path: string, options: { props?: Record<string, unknown>; locals?: object } = {}): Promise<string> {
  if (!server || !container) throw new Error("the render server did not start");
  const piece = (await server.ssrLoadModule(join(kitRoot, "src", path))).default as Piece;
  return container.renderToString(piece, { props: options.props ?? {}, locals: options.locals ?? {} });
}

const ids = (html: string) => [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);

const pieces: [string, Record<string, unknown>][] = [
  ["components/consent-banner.astro", {}],
  ["components/line-tabs.astro", { tabs: [{ value: "a", label: "A" }, { value: "b", label: "B" }] }],
  ["components/newsletter-form.astro", {}],
  ["components/code-block.astro", { code: "bun add x" }],
];

describe("pageId", () => {
  it("counts per page and per prefix", () => {
    const page = {};
    expect([pageId(page, "consent"), pageId(page, "consent"), pageId(page, "line-tabs")]).toEqual(["consent-1", "consent-2", "line-tabs-1"]);
    expect(pageId({}, "consent")).toBe("consent-1");
  });
});

describe("element ids in rendered pieces", () => {
  it("come out the same on every render", async () => {
    for (const [path, props] of pieces) {
      const first = await render(path, { props });
      expect(ids(first).length).toBeGreaterThan(0);
      expect(await render(path, { props })).toBe(first);
    }
  });

  it("differ between two instances on one page", async () => {
    for (const [path, props] of pieces) {
      const locals = {};
      const page = (await render(path, { props, locals })) + (await render(path, { props, locals }));
      const found = ids(page);
      expect(new Set(found).size).toBe(found.length);
    }
  });

  it("still take an explicit uid", async () => {
    const html = await render("components/newsletter-form.astro", { props: { uid: "signup" } });
    expect(ids(html)).toContain("signup-email");
  });
});
