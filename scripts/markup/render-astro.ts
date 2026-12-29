import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { markupFunction } from "../../packages/brand-roster/markup-functions.ts";

type Job = {
  name: string;
  file: string;
  props: Record<string, unknown>;
  slots?: Record<string, string>;
  functions?: Record<string, string>;
};
type Result = string | { error: string };

const root = fileURLToPath(new URL("../../", import.meta.url));
const astroApp = join(root, "boilerplates/astro-app");
const req = createRequire(join(astroApp, "package.json"));
const { getViteConfig } = await import(req.resolve("astro/config"));
const astroReq = createRequire(req.resolve("astro/package.json"));
const { createServer } = await import(astroReq.resolve("vite"));
const configFn = getViteConfig({ logLevel: "silent" }, { root: astroApp });
const viteConfig = await configFn({ command: "serve", mode: "test" });
const server = await createServer({
  ...viteConfig,
  configFile: false,
  logLevel: "silent",
  server: { middlewareMode: true, hmr: false, ws: false },
});

try {
  const { experimental_AstroContainer } = await server.ssrLoadModule("astro/container");
  const jobs: Job[] = JSON.parse(readFileSync(process.env.MARKUP_JOBS ?? "", "utf8"));
  const container = await experimental_AstroContainer.create();
  const modCache = new Map<string, Promise<{ default: unknown }>>();
  const loadMod = (file: string): Promise<{ default: unknown }> => {
    let cached = modCache.get(file);
    if (!cached) {
      cached = server.ssrLoadModule(file) as Promise<{ default: unknown }>;
      modCache.set(file, cached);
    }
    return cached;
  };
  const out: Record<string, Result> = {};
  const BATCH = 16;
  for (let i = 0; i < jobs.length; i += BATCH) {
    await Promise.all(
      jobs.slice(i, i + BATCH).map(async (job) => {
        try {
          const mod = await loadMod(job.file);
          const Component = mod.default;
          const functions = Object.fromEntries(
            Object.entries(job.functions ?? {}).map(([key, name]) => [key, markupFunction(name)]),
          );
          out[job.name] = await container.renderToString(Component, {
            props: { ...job.props, ...functions },
            slots: job.slots ?? {},
          });
        } catch (error) {
          out[job.name] = { error: error instanceof Error ? error.message : String(error) };
        }
      }),
    );
  }
  writeFileSync(process.env.MARKUP_OUT ?? "", JSON.stringify(out));
} finally {
  await server.close();
}
