import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Framework = "astro" | "svelte" | "all";

const astroConfigs = ["astro.config.ts", "astro.config.mjs", "astro.config.js", "astro.config.cjs"];
const svelteConfigs = ["svelte.config.ts", "svelte.config.js", "svelte.config.mjs", "svelte.config.cjs"];
const astroPackages = ["@hmziqrs/brand-astro", "astro"];
const sveltePackages = ["@hmziqrs/brand-svelte", "@sveltejs/kit", "svelte"];
const agentsFrameworkLine = /Framework:\s*(astro|svelte)\b/i;

function readAgentsFramework(cwd: string): "astro" | "svelte" | null {
  const file = join(cwd, "AGENTS.md");
  if (!existsSync(file)) return null;
  try {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const match = line.match(agentsFrameworkLine);
      if (match?.[1] !== undefined) {
        return match[1].toLowerCase() as "astro" | "svelte";
      }
    }
  } catch {
    return null;
  }
  return null;
}

function detectProjectFramework(cwd: string): Framework {
  let hasAstro = astroConfigs.some((name) => existsSync(join(cwd, name)));
  let hasSvelte = svelteConfigs.some((name) => existsSync(join(cwd, name)));
  const pkgPath = join(cwd, "package.json");
  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
        dependencies?: Record<string, unknown>;
        devDependencies?: Record<string, unknown>;
      };
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      if (astroPackages.some((name) => Object.hasOwn(deps, name))) hasAstro = true;
      if (sveltePackages.some((name) => Object.hasOwn(deps, name))) hasSvelte = true;
    } catch {
      return hasAstro && !hasSvelte ? "astro" : hasSvelte && !hasAstro ? "svelte" : "all";
    }
  }
  if (hasAstro && !hasSvelte) return "astro";
  if (hasSvelte && !hasAstro) return "svelte";
  return "all";
}

export function detectFramework(cwd: string, preferProject = false): Framework {
  if (preferProject) {
    const project = detectProjectFramework(cwd);
    if (project !== "all") return project;
    return readAgentsFramework(cwd) ?? "all";
  }
  return readAgentsFramework(cwd) ?? detectProjectFramework(cwd);
}

export function parseFramework(value: string | undefined, cwd: string): Framework {
  if (value === undefined) return detectFramework(cwd);
  const normalized = value.trim().toLowerCase();
  if (normalized === "astro" || normalized === "svelte" || normalized === "all") return normalized;
  throw new Error(`Invalid --framework "${value}". Expected astro, svelte, or all.`);
}
