import { existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { messagesAreFresh, stampMessages } from "../packages/brand-core/src/i18n/stamp.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

export type I18nProject = { name: string; project: string; outdir: string };

export const I18N_PROJECTS: readonly I18nProject[] = [
  { name: "kit", project: "i18n/project.inlang", outdir: "i18n/paraglide" },
  {
    name: "svelte-app",
    project: "boilerplates/svelte-app/project.inlang",
    outdir: "boilerplates/svelte-app/src/lib/paraglide",
  },
  {
    name: "astro-app",
    project: "boilerplates/astro-app/project.inlang",
    outdir: "boilerplates/astro-app/src/paraglide",
  },
  { name: "site", project: "apps/site/project.inlang", outdir: "apps/site/src/paraglide" },
];

export async function compileI18n(options: { force?: boolean; only?: string[] } = {}): Promise<string[]> {
  const stale = I18N_PROJECTS.filter((entry) => {
    if (options.only && !options.only.includes(entry.name)) return false;
    const projectDir = join(root, entry.project);
    if (!existsSync(join(projectDir, "settings.json"))) return false;
    return Boolean(options.force) || !messagesAreFresh(projectDir, join(root, entry.outdir));
  });
  if (stale.length === 0) return [];
  const { compile } = await import("@inlang/paraglide-js");
  return Promise.all(
    stale.map(async (entry) => {
      const projectDir = join(root, entry.project);
      const outdir = join(root, entry.outdir);
      await compile({
        project: projectDir,
        outdir,
        strategy: ["url", "baseLocale"],
        outputStructure: "message-modules",
        emitTsDeclarations: true,
      });
      stampMessages(projectDir, outdir);
      return relative(root, outdir);
    }),
  );
}

if (import.meta.main) {
  const force = process.argv.includes("--force");
  const only = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  const done = await compileI18n({ force, only: only.length ? only : undefined });
  if (done.length) console.log(`Compiled messages: ${done.join(", ")}`);
}
