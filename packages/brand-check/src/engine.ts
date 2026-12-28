import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import {
  changedSince,
  collectWithCache,
  commentExtensions,
  createScanCache,
  exemption,
  isBin,
  sourceAt,
  sourceExtensions,
} from "./files.ts";
import { aboveH1Source } from "./rules/above-h1.ts";
import { classes, greySurface, harvest, loadTailwind, type Tailwind } from "./rules/classes.ts";
import { colors } from "./rules/colors.ts";
import { comments } from "./rules/comments.ts";
import { controls } from "./rules/controls.ts";
import { intl, literalText, localeLinks, messages, rtl } from "./rules/i18n.ts";
import { kitMap, kitShadow, sourcesFindings } from "./rules/kit.ts";
import { checkPage } from "./rules/html.ts";
import { checkSite } from "./rules/site.ts";
import { labels } from "./rules/labels.ts";
import { motion } from "./rules/motion.ts";
import { wrapper } from "./rules/wrapper.ts";
import { primitiveCopy } from "./rules/primitive-copy.ts";
import { radiusNesting } from "./rules/radius.ts";
import { scanScale } from "./rules/scale.ts";
import { sectionLedeProp } from "./rules/section-lede-prop.ts";
import { splitHeading } from "./rules/split-heading.ts";
import { finishedBuildRules, htmlRules, optInRules, sourceRules, warningRules } from "./rules.ts";
import { pageOf } from "./rules/page.ts";
import { suppressions } from "./rules/suppressions.ts";
import type { Finding, HtmlOptions, HtmlRule, Rule, ScanCache, SourceOptions } from "./types.ts";

const scanners = {
  colors,
  motion,
  controls,
  labels,
  "above-h1": aboveH1Source,
  "literal-text": literalText,
  rtl,
  intl,
  messages,
  "locale-links": localeLinks,
  "radius-nesting": radiusNesting,
  "primitive-copy": primitiveCopy,
  wrapper,
  "grey-surface": greySurface,
  "section-lede-prop": sectionLedeProp,
  "split-heading": splitHeading,
};
const gates = { comments, suppressions };

type ScannerKey = keyof typeof scanners;
type GateKey = keyof typeof gates;
type ScaleKey = "scale" | "scale-names";

const isScanner = (rule: Rule): rule is ScannerKey => Object.hasOwn(scanners, rule);
const isGate = (rule: Rule): rule is GateKey => Object.hasOwn(gates, rule);
const isScaleRule = (rule: Rule): rule is ScaleKey => rule === "scale" || rule === "scale-names";
const isHtmlRule = (rule: Rule): rule is HtmlRule => htmlRules.some((candidate) => candidate === rule);

type RunCtx = { roots: readonly string[]; options: SourceOptions; cwd: string; cache: ScanCache };
type ClassCtx = {
  tailwind: Tailwind;
  declared: { defined: Set<string>; vars: Set<string> };
  ban?: ReadonlySet<string>;
};

function readFileCached(file: string, cache: ScanCache): Promise<string> {
  const existing = cache.files.get(file);
  if (existing !== undefined) return existing;
  const promise = readFile(file, "utf8");
  cache.files.set(file, promise);
  return promise;
}

async function readFiles(files: readonly string[], cache: ScanCache): Promise<Map<string, string>> {
  const entries = await Promise.all(
    files.map(async (file): Promise<[string, string]> => [file, await readFileCached(file, cache)]),
  );
  return new Map(entries);
}

const tailwindCaches = new WeakMap<ScanCache, Map<string, Promise<Tailwind>>>();
const harvestCaches = new WeakMap<ScanCache, Map<string, { defined: Set<string>; vars: Set<string> }>>();

function harvestCached(file: string, source: string, cache: ScanCache): { defined: Set<string>; vars: Set<string> } {
  let map = harvestCaches.get(cache);
  if (map === undefined) {
    map = new Map();
    harvestCaches.set(cache, map);
  }
  const cached = map.get(file);
  if (cached !== undefined) return cached;
  const entry = { defined: new Set<string>(), vars: new Set<string>() };
  harvest(file, source, entry.defined, entry.vars);
  map.set(file, entry);
  return entry;
}

function loadTailwindCached(stylesheet: string | readonly string[], cwd: string, cache: ScanCache): Promise<Tailwind> {
  let map = tailwindCaches.get(cache);
  if (map === undefined) {
    map = new Map();
    tailwindCaches.set(cache, map);
  }
  const list = (typeof stylesheet === "string" ? [stylesheet] : [...stylesheet]).sort();
  const key = `${cwd}\0${list.join("\0")}`;
  const cached = map.get(key);
  if (cached !== undefined) return cached;
  const promise = loadTailwind(stylesheet, cwd);
  map.set(key, promise);
  return promise;
}

function gateFindingsForFile(
  file: string,
  source: string,
  state: {
    rules: readonly GateKey[];
    since: string | undefined;
    cache: ScanCache;
    exempt: (file: string, rule: Rule) => boolean;
  },
): Finding[] {
  const context = {
    previous: state.since !== undefined ? sourceAt(state.since, file, state.cache) : undefined,
    bin: source.startsWith("#!") && isBin(file),
  };
  return state.rules.flatMap((rule) => (state.exempt(file, rule) ? [] : gates[rule](file, source, context)));
}

async function checkGates(ctx: RunCtx, rules: readonly GateKey[]): Promise<Finding[]> {
  if (rules.length === 0) return [];
  const exempt = exemption(ctx.options.exempt, ctx.cwd);
  const since = ctx.options.since;
  const changed = since !== undefined ? changedSince(since, ctx.cwd, ctx.cache) : null;
  const accept = (file: string): boolean => commentExtensions.test(file);
  const collected = (await collectWithCache(ctx.roots, accept, { cwd: ctx.cwd, cache: ctx.cache })).filter(accept);
  const files = changed === null ? collected : collected.filter((file) => changed.has(file));
  const contents = await readFiles(files, ctx.cache);
  const state = { rules, since, cache: ctx.cache, exempt };
  return files.flatMap((file) => gateFindingsForFile(file, contents.get(file) ?? "", state));
}

export async function checkSource(roots: readonly string[], options: SourceOptions = {}): Promise<Finding[]> {
  const ctx: RunCtx = {
    roots,
    options,
    cwd: options.cwd ?? process.cwd(),
    cache: options.cache ?? createScanCache(),
  };
  const requested =
    options.rules ??
    sourceRules.filter(
      (rule) => !optInRules.includes(rule) && (rule !== "classes" || options.stylesheet !== undefined),
    );
  const gateRules = requested.filter(isGate);
  const brandRules = requested.filter((rule) => !isGate(rule));
  const [brandFindings, gateFindings] = await Promise.all([
    brandRules.length > 0 ? checkBrand(ctx, brandRules) : Promise.resolve<Finding[]>([]),
    checkGates(ctx, gateRules),
  ]);
  return [...brandFindings, ...gateFindings];
}

async function prepareClasses(
  files: readonly string[],
  contents: ReadonlyMap<string, string>,
  ctx: RunCtx,
): Promise<ClassCtx> {
  if (ctx.options.stylesheet === undefined)
    throw new Error("The classes rule needs options.stylesheet, the site's Tailwind entry stylesheet");
  const extraFiles =
    ctx.options.defines !== undefined && ctx.options.defines.length > 0
      ? await collectWithCache(ctx.options.defines, (file) => sourceExtensions.test(file), {
          cwd: ctx.cwd,
          cache: ctx.cache,
        })
      : [];
  const missing = extraFiles.filter((file) => !contents.has(file));
  const [tailwind, extraContents] = await Promise.all([
    loadTailwindCached(ctx.options.stylesheet, ctx.cwd, ctx.cache),
    readFiles(missing, ctx.cache),
  ]);
  const declared = { defined: new Set<string>(), vars: new Set<string>() };
  for (const file of new Set([...files, ...extraFiles])) {
    const source = contents.get(file) ?? extraContents.get(file) ?? "";
    const entry = harvestCached(file, source, ctx.cache);
    for (const name of entry.defined) declared.defined.add(name);
    for (const name of entry.vars) declared.vars.add(name);
  }
  return { tailwind, declared, ban: new Set(ctx.options.ban) };
}

type BrandScan = {
  rules: readonly ScannerKey[];
  scaleRules: readonly ScaleKey[];
  exempt: (file: string, rule: Rule) => boolean;
  classCtx: ClassCtx | null;
};

function scanBrandFile(file: string, source: string, scan: BrandScan): Finding[] {
  const findings: Finding[] = [];
  for (const rule of scan.rules) if (!scan.exempt(file, rule)) findings.push(...scanners[rule](file, source));
  const activeScale = scan.scaleRules.filter((rule) => !scan.exempt(file, rule));
  if (activeScale.length > 0) {
    for (const finding of scanScale(file, source))
      if (activeScale.some((rule) => rule === finding.rule)) findings.push(finding);
  }
  if (scan.classCtx !== null && !scan.exempt(file, "classes"))
    findings.push(...classes(file, source, scan.classCtx.tailwind, scan.classCtx.declared, scan.classCtx.ban));
  return findings;
}

function sinceFiles(files: readonly string[], ctx: RunCtx): readonly string[] {
  if (ctx.options.since === undefined) return files;
  const changed = changedSince(ctx.options.since, ctx.cwd, ctx.cache);
  return files.filter((file) => changed.has(file));
}

function kitFindings(
  files: readonly string[],
  contents: ReadonlyMap<string, string>,
  state: { requested: readonly Rule[]; exempt: (file: string, rule: Rule) => boolean; ctx: RunCtx },
): Finding[] {
  const { ctx, exempt, requested } = state;
  if (ctx.options.kit === undefined || ctx.options.kit.length === 0) return [];
  const kit = kitMap(ctx.options.kit, ctx.cwd);
  const out: Finding[] = [];
  if (requested.includes("kit-shadow"))
    out.push(...files.filter((file) => !exempt(file, "kit-shadow")).flatMap((file) => kitShadow(file, kit)));
  if (requested.includes("sources") && ctx.options.stylesheet !== undefined)
    out.push(
      ...sourcesFindings(files, contents, kit, [ctx.options.stylesheet].flat()).filter(
        (finding) => !exempt(finding.file, "sources"),
      ),
    );
  return out;
}

async function checkBrand(ctx: RunCtx, requested: readonly Rule[]): Promise<Finding[]> {
  const files = await collectWithCache(ctx.roots, (file) => sourceExtensions.test(file), {
    cwd: ctx.cwd,
    cache: ctx.cache,
  });
  const needsAllFiles = requested.includes("classes") || requested.includes("sources");
  const targetFiles = sinceFiles(files, ctx);
  const contents = await readFiles(needsAllFiles ? files : targetFiles, ctx.cache);
  const classCtx = requested.includes("classes") ? await prepareClasses(files, contents, ctx) : null;
  const exempt = exemption(ctx.options.exempt, ctx.cwd);
  const scan: BrandScan = {
    rules: requested.filter(isScanner),
    scaleRules: requested.filter(isScaleRule),
    exempt,
    classCtx,
  };
  const found = targetFiles.flatMap((file) => scanBrandFile(file, contents.get(file) ?? "", scan));
  return [...found, ...kitFindings(files, contents, { requested, exempt, ctx })];
}

export async function checkHtml(dir: string, options: HtmlOptions = {}): Promise<Finding[]> {
  const cwd = options.cwd ?? process.cwd();
  const cache = options.cache ?? createScanCache();
  const requested = (options.rules ?? htmlRules.filter((rule) => !warningRules.includes(rule))).filter(isHtmlRule);
  const rules = requested.filter((rule) => options.finished === true || !finishedBuildRules.includes(rule));
  const exempt = exemption(options.exempt, cwd);
  const files = await collectWithCache([dir], (file) => file.endsWith(".html"), { cwd, cache, built: true });
  const contents = await readFiles(files, cache);
  const target = resolve(cwd, dir);
  const root = target.endsWith(".html") ? dirname(target) : target;
  const pages = files.map((file) => pageOf(root, file, contents.get(file) ?? ""));
  const found = pages.flatMap((page) => checkPage(page, new Set(rules.filter((rule) => !exempt(page.file, rule)))));
  return [
    ...found,
    ...checkSite(root, pages, { rules, exempt, siteMaterial: options.siteMaterial, family: options.family }),
  ];
}

export { isLabel } from "./rules/labels.ts";
