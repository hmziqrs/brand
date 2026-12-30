import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { resolveScopes, type LoadedConfig } from "../config.ts";
import type { HtmlOptions } from "../types.ts";
import { find, findAll, hasSlot } from "../rules/dom.ts";
import { symbolOf } from "../rules/look.ts";
import { pageOf } from "../rules/page.ts";
import { staleReason } from "./stale-build.ts";
import { hasPackage, holdsHtml, pagesDir } from "./tools.ts";

export type Status = "ok" | "warn" | "fail";
export type CheckResult = { id: string; status: Status; detail: string; fix?: string };

type FamilySite = { id: string; symbol?: string; material?: string | null; maker?: string };
type SiteConfig = {
  id: string;
  name?: string;
  maker?: string;
  material?: string | null;
  sitemap?: string | false;
  family?: { sites?: readonly FamilySite[] };
  icons?: boolean | { dir: string };
};
type LoadedSite = { file: string; text: string; site: SiteConfig };
type SiteIcons = Pick<HtmlOptions, "siteMaterial" | "family">;
type SiteContext = { cwd: string; dist: string | undefined; loaded: LoadedSite | undefined; icons: SiteIcons };

const siteFiles = ["src/site.ts", "src/lib/site.ts", "site.ts", "src/site.js", "src/lib/site.js"];
const buildDirs = ["dist", "build"];
const publicDirs = ["public", "static"];

export const templateFaviconHashes: readonly string[] = [
  "166402de82ec980d44b4a557e24765a5e87acad564373238aa1d2cf4e5c64f2c",
];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isSite = (value: unknown): value is SiteConfig => isRecord(value) && typeof value.id === "string";
const isFamily = (value: unknown): value is readonly FamilySite[] => Array.isArray(value) && value.every(isSite);
const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export function buildDirOf(cwd: string, loaded: LoadedConfig | null): string | undefined {
  const scoped = loaded === null ? [] : resolveScopes(loaded).flatMap((scope) => scope.html ?? []);
  const own = scoped.filter((dir) => !relative(cwd, dir).startsWith(".."));
  return [...own, ...buildDirs.map((dir) => join(cwd, dir)), ...scoped].map(pagesDir).find(holdsHtml);
}

export function usesHmziqProfile(loaded: LoadedConfig | null): boolean {
  const scopes = loaded?.config.scopes ?? [];
  return scopes.length === 0 || scopes.some((scope) => (scope.profile ?? "hmziq") === "hmziq");
}

async function loadSite(cwd: string): Promise<LoadedSite | CheckResult | undefined> {
  const file = siteFiles.map((path) => join(cwd, path)).find((path) => existsSync(path));
  if (file === undefined) return undefined;
  const failed = (detail: string): CheckResult => ({
    id: "site",
    status: "warn",
    detail: `${relative(cwd, file)}: ${detail}`,
    fix: "export default defineSite({ ... }) and keep framework-only imports out of the site config",
  });
  try {
    const module: unknown = await import(pathToFileURL(file).href);
    const site = isRecord(module) ? [module.default, module.site].find(isSite) : undefined;
    return site === undefined ? failed("exports no site") : { file, text: readFileSync(file, "utf8"), site };
  } catch (error) {
    return failed(`could not be loaded: ${messageOf(error)}`);
  }
}

async function loadRoster(cwd: string): Promise<readonly FamilySite[]> {
  try {
    const entry = createRequire(join(resolve(cwd), "package.json")).resolve("@hmziqrs/brand-core/presets/hmziq");
    const module: unknown = await import(pathToFileURL(entry).href);
    return isRecord(module) && isFamily(module.hmziqSites) ? module.hmziqSites : [];
  } catch {
    return [];
  }
}

function checkPreset({ loaded }: SiteContext, roster: readonly FamilySite[]): CheckResult | undefined {
  if (loaded === undefined) return undefined;
  const { site, text } = loaded;
  const entry = roster.find((candidate) => candidate.id === site.id);
  if (entry === undefined) return { id: "site", status: "ok", detail: `${site.id} (not in the hmziq roster)` };
  const sites = site.family?.sites ?? [];
  const usesPreset = /presets\/hmziq/.test(text) || sites.some((other) => roster.some(({ id }) => id === other.id));
  if (!usesPreset) {
    return {
      id: "site",
      status: "fail",
      detail: `${site.id} is in the hmziq roster but its site config does not use the preset`,
      fix: 'import { hmziq } from "@hmziqrs/brand-core/presets/hmziq" and set preset: hmziq in defineSite',
    };
  }
  if (entry.maker !== undefined && site.maker !== entry.maker) {
    return {
      id: "site",
      status: "fail",
      detail: `${site.id} maker is ${site.maker === undefined ? "off" : JSON.stringify(site.maker)}; the roster says ${JSON.stringify(entry.maker)}`,
      fix: "delete maker from the site config so the roster's maker is used",
    };
  }
  return {
    id: "site",
    status: "ok",
    detail: `${site.id} (hmziq preset${entry.maker === undefined ? "" : `, ${entry.maker}`})`,
  };
}

function materialsInBuild(dist: string, { family = [] }: SiteIcons, stopOnFirst = false): string[] {
  const textured = new Set(family.filter(({ material }) => Boolean(material)).map(({ symbol }) => symbol));
  const used = new Set<string>();
  const htmlFiles = readdirSync(dist, { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".html"));
  for (const name of htmlFiles) {
    const html = readFileSync(join(dist, name), "utf8");
    const hasShader = html.includes("shader-material");
    const hasMark = textured.size > 0 && (html.includes('data-slot="mark"') || html.includes("data-slot='mark'"));
    if (!hasShader && !hasMark) continue;
    const { root } = pageOf(dist, name, html);
    if (hasMark) {
      for (const node of findAll(root, (n) => hasSlot(n, "mark") && textured.has(symbolOf(n)))) {
        used.add(symbolOf(node));
      }
    }
    if (hasShader && find(root, (n) => hasSlot(n, "shader-material")) !== undefined) used.add("shader material");
    if (stopOnFirst && used.size > 0) break;
  }
  return [...used];
}

function checkTextures({ cwd, dist, icons }: SiteContext): CheckResult | undefined {
  if (dist === undefined) return undefined;
  const installed = hasPackage("@hmziqrs/brand-textures", cwd);
  const used = materialsInBuild(dist, icons, installed);
  if (used.length === 0) return undefined;
  if (installed) return { id: "textures", status: "ok", detail: "@hmziqrs/brand-textures installed" };
  return {
    id: "textures",
    status: "fail",
    detail: `@hmziqrs/brand-textures is missing, and the build uses materials: ${used.join(", ")}`,
    fix: "bun add @hmziqrs/brand-textures at the version of the other brand packages",
  };
}

function faviconFile({ cwd, dist, loaded }: SiteContext): string | undefined {
  const icons = loaded?.site.icons;
  const dirs = [
    ...(dist === undefined ? [] : [dist]),
    ...publicDirs.map((dir) => join(cwd, dir)),
    ...(isRecord(icons) && typeof icons.dir === "string" ? [resolve(cwd, icons.dir)] : []),
  ];
  return dirs.map((dir) => join(dir, "favicon.svg")).find((file) => existsSync(file));
}

export const faviconHash = (svg: string): string => createHash("sha256").update(svg.trim()).digest("hex");

function checkFavicon(context: SiteContext): CheckResult | undefined {
  const file = faviconFile(context);
  if (file === undefined) return undefined;
  const svg = readFileSync(file, "utf8");
  const shown = relative(context.cwd, file);
  const fix = "render the site's own icon pack with its symbol and material, then point icons.dir at it";
  if (templateFaviconHashes.includes(faviconHash(svg)))
    return { id: "favicon", status: "fail", detail: `${shown} is still the starter template's icon`, fix };
  const textured = /<(?:image|pattern)\b/.test(svg);
  if (typeof context.icons.siteMaterial === "string" && !textured)
    return {
      id: "favicon",
      status: "fail",
      detail: `${shown} is flat; its material is ${context.icons.siteMaterial}`,
      fix,
    };
  if (context.icons.siteMaterial === null && textured)
    return { id: "favicon", status: "fail", detail: `${shown} has a material; this project keeps a plain icon`, fix };
  return { id: "favicon", status: "ok", detail: shown };
}

function checkManifest({ cwd, dist, loaded }: SiteContext): CheckResult | undefined {
  if (loaded === undefined) return undefined;
  const dirs = [...(dist === undefined ? [] : [dist]), ...publicDirs.map((dir) => join(cwd, dir))];
  const file = dirs.map((dir) => join(dir, "site.webmanifest")).find((path) => existsSync(path));
  if (file === undefined) return undefined;
  const expected = loaded.site.name ?? loaded.site.id;
  const shown = relative(cwd, file);
  let name: unknown;
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
    name = isRecord(parsed) ? parsed.name : undefined;
  } catch (error) {
    return { id: "manifest", status: "fail", detail: `${shown}: ${messageOf(error)}`, fix: "write valid JSON" };
  }
  if (name === expected) return { id: "manifest", status: "ok", detail: `${shown} (${expected})` };
  return {
    id: "manifest",
    status: "fail",
    detail: `${shown} name is ${JSON.stringify(name)}; the site is ${JSON.stringify(expected)}`,
    fix: `set name and short_name to ${JSON.stringify(expected)}, or serve the file from the icon pack`,
  };
}

const serverBuildDirs = buildDirs.flatMap((dir) => [join(dir, "client"), join(dir, "prerendered")]);

function builtFile({ cwd, dist }: SiteContext, name: string): string | undefined {
  const folders = [...(dist === undefined ? [] : [dist]), ...serverBuildDirs.map((dir) => join(cwd, dir))];
  return folders.map((dir) => join(dir, name)).find((file) => existsSync(file));
}

function checkSitemap(context: SiteContext): CheckResult | undefined {
  const { dist, loaded } = context;
  if (dist === undefined || loaded?.site.sitemap === false) return undefined;
  const missing = ["sitemap-index.xml", "sitemap-0.xml"].filter((name) => builtFile(context, name) === undefined);
  const robots = builtFile(context, "robots.txt");
  const named = robots !== undefined && /^sitemap:.*\/sitemap-index\.xml\s*$/im.test(readFileSync(robots, "utf8"));
  const problems = [
    ...(missing.length > 0 ? [`the build has no ${missing.join(" or ")}`] : []),
    ...(named ? [] : ["robots.txt does not name sitemap-index.xml"]),
  ];
  if (problems.length === 0) return { id: "sitemap", status: "ok", detail: "sitemap-index.xml, named in robots.txt" };
  return {
    id: "sitemap",
    status: "fail",
    detail: problems.join("; "),
    fix: "generate sitemap-index.xml and sitemap-0.xml, and add Sitemap: <site url>/sitemap-index.xml to robots.txt",
  };
}

function builtCss(dist: string): string {
  const files = readdirSync(dist, { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(".css") && !name.startsWith("pagefind"))
    .sort();
  const home = join(dist, "index.html");
  const html = existsSync(home) ? readFileSync(home, "utf8") : "";
  const inline = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)];
  return [
    ...files.map((name) => readFileSync(join(dist, name), "utf8")),
    ...inline.map((match) => match[1] ?? ""),
  ].join("\n");
}

const darkSelector = /^(?::root|html)?\.dark$|^\[data-theme=["']?dark["']?\]$/;

export function darkTokens(css: string): Map<string, string> {
  const clean = css.includes("/*") ? css.replace(/\/\*[\s\S]*?\*\//g, "") : css;
  const light = new Map<string, string>();
  const dark = new Map<string, string>();
  for (const [, selectors = "", body = ""] of clean.matchAll(/([^{};]*)\{([^{}]*)\}/g)) {
    const list = selectors.split(",").map((selector) => selector.trim());
    const isDark = list.some((selector) => darkSelector.test(selector));
    if (!isDark && !list.includes(":root")) continue;
    for (const [, name = "", value = ""] of body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g))
      (isDark ? dark : light).set(name, value.trim());
  }
  const all = new Map([...light, ...dark]);
  const resolveVar = (value: string, seen: ReadonlySet<string>): string => {
    const name = /^var\(\s*--([\w-]+)\s*\)$/.exec(value)?.[1];
    const next = name === undefined || seen.has(name) ? undefined : all.get(name);
    return name === undefined || next === undefined ? value : resolveVar(next, new Set([...seen, name]));
  };
  return new Map([...dark].map(([name, value]) => [name, resolveVar(value, new Set([name]))]));
}

function checkDarkCard({ dist }: SiteContext): CheckResult | undefined {
  if (dist === undefined) return undefined;
  const tokens = darkTokens(builtCss(dist));
  const card = tokens.get("card");
  const background = tokens.get("background");
  if (card === undefined || background === undefined) return undefined;
  if (card === background) return { id: "dark-card", status: "ok", detail: `--card matches --background (${card})` };
  return {
    id: "dark-card",
    status: "fail",
    detail: `dark --card is ${card} and --background is ${background}, so cards show as gray boxes`,
    fix: "update @hmziqrs/brand-core, or delete the dark --card override in the site's own palette",
  };
}

function onBuild(
  context: SiteContext,
  check: (context: SiteContext) => CheckResult | undefined,
  getStale: () => string | undefined,
): CheckResult | undefined {
  const result = check(context);
  if (result?.status !== "fail" || context.dist === undefined) return result;
  const withoutBuild = check({ ...context, dist: undefined });
  if (withoutBuild?.status === "fail") return withoutBuild;
  const stale = getStale();
  if (stale === undefined) return result;
  return { id: result.id, status: "fail", detail: stale, fix: "rebuild first, then run doctor again" };
}

export async function siteChecks(cwd: string, config: LoadedConfig | null): Promise<CheckResult[]> {
  if (!usesHmziqProfile(config)) return [];
  const [loaded, roster] = await Promise.all([loadSite(cwd), loadRoster(cwd)]);
  const failure = loaded !== undefined && "status" in loaded ? loaded : undefined;
  const site = loaded !== undefined && "site" in loaded ? loaded : undefined;
  const icons = iconsOf(site?.site, roster);
  const dist = buildDirOf(cwd, config);
  const context: SiteContext = { cwd, dist, loaded: site, icons };
  let staleComputed = false;
  let staleValue: string | undefined;
  const getStale = (): string | undefined => {
    if (!staleComputed) {
      staleComputed = true;
      staleValue = dist === undefined ? undefined : staleReason(cwd, dist);
    }
    return staleValue;
  };
  const checks = [
    failure ?? checkPreset(context, roster),
    ...[checkTextures, checkFavicon, checkManifest, checkSitemap, checkDarkCard].map((check) =>
      onBuild(context, check, getStale),
    ),
  ];
  return checks.filter((check) => check !== undefined);
}

function iconsOf(site: SiteConfig | undefined, roster: readonly FamilySite[]): SiteIcons {
  if (site === undefined) return {};
  const entries = [...(site.family?.sites ?? []), ...roster];
  const entry = roster.find(({ id }) => id === site.id) ?? entries.find(({ id }) => id === site.id);
  const material = typeof site.material === "string" ? site.material : entry && (entry.material ?? null);
  const bySymbol = new Map(entries.map((listed) => [listed.symbol, listed.material ?? null]));
  const family = [...bySymbol].flatMap(([symbol, own]) => (symbol === undefined ? [] : [{ symbol, material: own }]));
  return { ...(material === undefined ? {} : { siteMaterial: material }), family };
}

export async function siteIconsOf(cwd: string): Promise<SiteIcons> {
  const [loaded, roster] = await Promise.all([loadSite(cwd), loadRoster(cwd)]);
  return iconsOf(loaded !== undefined && "site" in loaded ? loaded.site : undefined, roster);
}
