import { createRequire } from "node:module";
import { join } from "node:path";
import { experimental_AstroContainer } from "astro/container";
import { getViteConfig } from "astro/config";
import brand from "../integration/index.ts";
import { kitRoot } from "../integration/paths.ts";

type Server = { ssrLoadModule(file: string): Promise<Record<string, unknown>>; close(): Promise<void> };
type Vite = { createServer(config: Record<string, unknown>): Promise<Server> };
type Container = Awaited<ReturnType<typeof experimental_AstroContainer.create>>;
type Piece = Parameters<Container["renderToString"]>[0];
export type RenderOptions = { props?: Record<string, unknown>; slots?: Record<string, string>; locals?: object };
export type Renderer = { render(path: string, options?: RenderOptions): Promise<string>; close(): Promise<void> };

export async function startRenderer(site?: string): Promise<Renderer> {
  const kitRequire = createRequire(join(kitRoot, "package.json"));
  const vite = (await import(createRequire(kitRequire.resolve("astro/package.json")).resolve("vite"))) as Vite;
  const config = (await getViteConfig(
    { logLevel: "silent" },
    { root: kitRoot, logLevel: "silent", integrations: [brand({ check: false, site })] },
  )({ command: "serve", mode: "test" })) as Record<string, unknown>;
  const server = await vite.createServer({
    ...config,
    configFile: false,
    logLevel: "silent",
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: "custom",
  });
  const container = await experimental_AstroContainer.create();
  return {
    async render(path, { props = {}, slots = {}, locals = {} } = {}) {
      const piece = (await server.ssrLoadModule(join(kitRoot, "src", path))).default as Piece;
      return container.renderToString(piece, { props, slots, locals });
    },
    close: () => server.close(),
  };
}
