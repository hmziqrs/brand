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
declare const test: (name: string, fn: () => Promise<void>) => void;

const root = fileURLToPath(new URL("../../", import.meta.url));
const req = createRequire(join(root, "boilerplates/astro-app/package.json"));
const { experimental_AstroContainer } = await import(req.resolve("astro/container"));

test("renders every markup job with the Astro container", async () => {
  const jobs: Job[] = JSON.parse(readFileSync(process.env.MARKUP_JOBS ?? "", "utf8"));
  const container = await experimental_AstroContainer.create();
  const out: Record<string, Result> = {};
  for (const job of jobs) {
    try {
      const { default: Component } = await import(job.file);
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
  }
  writeFileSync(process.env.MARKUP_OUT ?? "", JSON.stringify(out));
});
