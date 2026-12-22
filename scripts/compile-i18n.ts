import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "@inlang/paraglide-js";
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
  const compiled: string[] = [];
  for (const entry of I18N_PROJECTS) {
    if (options.only && !options.only.includes(entry.name)) continue;
    const projectDir = join(root, entry.project);
    if (!existsSync(join(projectDir, "settings.json"))) continue;
    const outdir = join(root, entry.outdir);
    if (!options.force && messagesAreFresh(projectDir, outdir)) continue;
    await compile({
      project: projectDir,
      outdir,
      strategy: ["url", "baseLocale"],
      outputStructure: "message-modules",
      emitTsDeclarations: true,
    });
    stampMessages(projectDir, outdir);
    compiled.push(relative(root, outdir));
  }
  return compiled;
}

export function compiledDirs(): string[] {
  return I18N_PROJECTS.map((entry) => join(root, entry.outdir)).filter(
    (dir) => existsSync(dir) && statSync(dir).isDirectory() && readdirSync(dir).length > 0,
  );
}

if (import.meta.main) {
  const force = process.argv.includes("--force");
  const only = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  const done = await compileI18n({ force, only: only.length ? only : undefined });
  if (done.length) console.log(`Compiled messages: ${done.join(", ")}`);
}
