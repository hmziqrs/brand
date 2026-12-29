import { dirname, resolve } from "node:path";
import { readBuild, type BuildFiles } from "./build-files.ts";
import { collectWithCache, createScanCache, exemption } from "./files.ts";
import { finishedBuildRules, htmlRules, warningRules } from "./rules.ts";
import { checkPage } from "./rules/html.ts";
import { pageOf, type Page } from "./rules/page.ts";
import { checkSite } from "./rules/site.ts";
import type { Finding, HtmlOptions, HtmlRule, ScanCache } from "./types.ts";

const isHtmlRule = (rule: string): rule is HtmlRule => htmlRules.some((candidate) => candidate === rule);
const perPageOnlyRules = new Set<HtmlRule>(["above-h1", "labels", "footer-form", "duplicate-lede"]);

const pageCaches = new WeakMap<ScanCache, Map<string, { source: string; page: Page }>>();
const buildCaches = new WeakMap<ScanCache, Map<string, BuildFiles>>();

function cachedPageOf(root: string, file: string, source: string, cache: ScanCache): Page {
  let map = pageCaches.get(cache);
  if (map === undefined) {
    map = new Map();
    pageCaches.set(cache, map);
  }
  const key = `${root}\0${file}`;
  const hit = map.get(key);
  if (hit !== undefined && hit.source === source) return hit.page;
  const page = pageOf(root, file, source);
  map.set(key, { source, page });
  return page;
}

function cachedBuildOf(root: string, cache: ScanCache): BuildFiles {
  let map = buildCaches.get(cache);
  if (map === undefined) {
    map = new Map();
    buildCaches.set(cache, map);
  }
  const hit = map.get(root);
  if (hit !== undefined) return hit;
  const build = readBuild(root);
  map.set(root, build);
  return build;
}

export async function runCheckHtml(
  dir: string,
  options: HtmlOptions,
  readFiles: (files: readonly string[], cache: ScanCache) => Promise<Map<string, string>>,
): Promise<Finding[]> {
  const cwd = options.cwd ?? process.cwd();
  const cache = options.cache ?? createScanCache();
  const requested = (options.rules ?? htmlRules.filter((rule) => !warningRules.includes(rule))).filter(isHtmlRule);
  const rules = requested.filter((rule) => options.finished === true || !finishedBuildRules.includes(rule));
  if (rules.length === 0) return [];
  const exempt = exemption(options.exempt, cwd);
  const files = await collectWithCache([dir], (file) => file.endsWith(".html"), { cwd, cache, built: true });
  const onlyPerPage = rules.every((rule) => perPageOnlyRules.has(rule));
  const activeFiles = onlyPerPage ? files.filter((file) => rules.some((rule) => !exempt(file, rule))) : files;
  const contents = await readFiles(activeFiles, cache);
  const target = resolve(cwd, dir);
  const root = target.endsWith(".html") ? dirname(target) : target;
  const pages = activeFiles.map((file) => cachedPageOf(root, file, contents.get(file) ?? "", cache));
  const found = pages.flatMap((page) => checkPage(page, new Set(rules.filter((rule) => !exempt(page.file, rule)))));
  if (onlyPerPage) return found;
  return [
    ...found,
    ...checkSite(root, pages, {
      rules,
      exempt,
      siteMaterial: options.siteMaterial,
      family: options.family,
      build: cachedBuildOf(root, cache),
    }),
  ];
}
