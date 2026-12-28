import { describe, expect, test } from "bun:test";
import { NO_KIT_FILE_IMPORT, importSegments } from "../docs.ts";

type Page = { slug: string; href: string; md: string; importLine: string | null };
type ExportMap = Record<string, unknown>;

const repo = decodeURIComponent(new URL("../../../", import.meta.url).pathname);
const workspacePackages: Record<string, string> = {
  "@hmziqrs/brand-svelte": "packages/brand-svelte",
  "@hmziqrs/brand-astro": "packages/brand-astro",
};
const importPattern = /^import (?:\{([^}]*)\}|(\w+)) from "([^"]+)"$/;

const registry = (await Bun.file(`${repo}packages/brand-roster/registry.json`).json()) as { pages: Page[] };

function splitSpecifier(specifier: string): { name: string; subpath: string } {
  const [scope = "", pkg = "", ...rest] = specifier.split("/");
  return { name: `${scope}/${pkg}`, subpath: rest.length > 0 ? `./${rest.join("/")}` : "." };
}

function matchExport(exportsMap: ExportMap, subpath: string): { target: unknown; capture: string } | undefined {
  if (subpath in exportsMap) return { target: exportsMap[subpath], capture: "" };
  for (const [key, target] of Object.entries(exportsMap)) {
    const star = key.indexOf("*");
    if (star === -1) continue;
    const prefix = key.slice(0, star);
    const suffix = key.slice(star + 1);
    if (subpath.length >= key.length - 1 && subpath.startsWith(prefix) && subpath.endsWith(suffix)) {
      return { target, capture: subpath.slice(prefix.length, subpath.length - suffix.length) };
    }
  }
  return undefined;
}

function conditionTarget(target: unknown): string | undefined {
  if (typeof target === "string") return target;
  if (target === null || typeof target !== "object") return undefined;
  const conditions = target as Record<string, unknown>;
  const picked = conditions.svelte ?? conditions.default ?? conditions.import;
  return typeof picked === "string" ? picked : undefined;
}

async function resolveSourceFile(specifier: string): Promise<string | undefined> {
  const { name, subpath } = splitSpecifier(specifier);
  const packageDir = workspacePackages[name];
  if (packageDir === undefined) return undefined;
  const dir = `${repo}${packageDir}`;
  const manifest = (await Bun.file(`${dir}/package.json`).json()) as { exports: ExportMap };
  const matched = matchExport(manifest.exports, subpath);
  const target = conditionTarget(matched?.target);
  if (matched === undefined || target === undefined) return undefined;
  const mapped = target.replaceAll("*", matched.capture).replace(/^\.\//, "");
  const candidates = mapped.startsWith("dist/")
    ? [mapped.replace(/^dist\/(?:src\/)?/, "src/lib/").replace(/\.js$/, ".ts")]
    : [mapped];
  for (const candidate of candidates) {
    const path = `${dir}/${candidate}`;
    if (await Bun.file(path).exists()) return path;
  }
  return undefined;
}

function exportedNames(source: string): Set<string> {
  const names = new Set<string>();
  for (const block of source.matchAll(/export (?:type )?\{([^}]*)\}/g)) {
    for (const item of (block[1] ?? "").split(",")) {
      const name = item
        .trim()
        .replace(/^type /, "")
        .split(/\s+as\s+/)
        .pop();
      if (name) names.add(name);
    }
  }
  for (const decl of source.matchAll(/export (?:const|function|class|let) (\w+)/g)) names.add(decl[1] ?? "");
  return names;
}

async function importProblems(slug: string, line: string): Promise<string[]> {
  const problems: string[] = [];
  const specs = [...line.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? "");
  if (specs.length === 0) return [`${slug}: Import line names no import`];
  for (const spec of specs) {
    const parsed = importPattern.exec(spec);
    if (parsed === null) {
      problems.push(`${slug}: unreadable import ${spec}`);
      continue;
    }
    const [, named = "", , specifier = ""] = parsed;
    const file = await resolveSourceFile(specifier);
    if (file === undefined) {
      problems.push(`${slug}: ${specifier} does not resolve through the package exports`);
      continue;
    }
    if (named === "") continue;
    const names = exportedNames(String(await Bun.file(file).text()));
    for (const item of named.split(",")) {
      const name = item.trim().split(/\s+as\s+/)[0] ?? "";
      if (name !== "" && !names.has(name)) problems.push(`${slug}: ${specifier} does not export ${name}`);
    }
  }
  return problems;
}

describe("component docs Import lines", () => {
  const componentPages = registry.pages.filter((page) => page.href.startsWith("/docs/components/"));

  test("every generated component page has an Import line that resolves in the workspace exports", async () => {
    expect(componentPages.length).toBeGreaterThan(40);
    const problems: string[] = [];
    for (const page of componentPages) {
      const line = page.md.split("\n").find((text) => text.startsWith("Import: "));
      if (line === undefined) {
        problems.push(`${page.slug}: no Import line`);
        continue;
      }
      if (line !== page.importLine) problems.push(`${page.slug}: registry importLine differs from the md`);
      if (line === NO_KIT_FILE_IMPORT) continue;
      problems.push(...(await importProblems(page.slug, line)));
      const hasAstro = line.includes("astro `");
      const svelteOnly = line.includes("Svelte only");
      if (hasAstro === svelteOnly)
        problems.push(`${page.slug}: Svelte only must mark exactly the pages with no Astro twin`);
    }
    expect(problems).toEqual([]);
  });

  test("the chart page says no kit file exists rather than naming another component", () => {
    const chart = componentPages.find((page) => page.slug === "chart");
    expect(chart?.importLine).toBe(NO_KIT_FILE_IMPORT);
  });

  test("the page import line splits back into its exact text for the HTML page", () => {
    for (const page of componentPages) {
      if (page.importLine === null) continue;
      const rebuilt = importSegments(page.importLine)
        .map((part) => (part.code ? `\`${part.text}\`` : part.text))
        .join("");
      expect(rebuilt).toBe(page.importLine);
    }
  });
});
