import { readFile } from "node:fs/promises";
import { changedSince, collect, commentExtensions, exemption, isBin, sourceAt, sourceExtensions } from "./src/files.ts";
import { classes, harvest, loadTailwind, type Tailwind } from "./src/rules/classes.ts";
import { colors } from "./src/rules/colors.ts";
import { comments } from "./src/rules/comments.ts";
import { checkPage } from "./src/rules/html.ts";
import { labels } from "./src/rules/labels.ts";
import { motion } from "./src/rules/motion.ts";
import { scale, scaleNames } from "./src/rules/scale.ts";
import { htmlRules, optInRules, sourceRules } from "./src/rules.ts";
import { suppressions } from "./src/rules/suppressions.ts";
import type { Finding, HtmlOptions, HtmlRule, Rule, SourceOptions } from "./src/types.ts";

export type { Exemption, Finding, HtmlOptions, HtmlRule, Rule, SourceOptions, SourceRule } from "./src/types.ts";
export { MissingRootError } from "./src/files.ts";
export { allRules, htmlRules, optInRules, sourceRules } from "./src/rules.ts";
export { ConfigError, defineConfig, findConfig, findConfigPath, loadConfig, missingStylesheet, profiles, resolveScopes, scopeExemption } from "./src/config.ts";
export type { BrandConfig, LegacyConfig, LoadedConfig, Profile, ResolvedScope, ScopeConfig } from "./src/config.ts";

const scanners = { colors, motion, labels, scale, "scale-names": scaleNames };
const gates = { comments, suppressions };

type ScannerKey = keyof typeof scanners;
type GateKey = keyof typeof gates;

const isScanner = (rule: Rule): rule is ScannerKey => Object.hasOwn(scanners, rule);
const isGate = (rule: Rule): rule is GateKey => Object.hasOwn(gates, rule);
const isHtmlRule = (rule: Rule): rule is HtmlRule => htmlRules.some((candidate) => candidate === rule);

type RunCtx = { roots: readonly string[]; options: SourceOptions; cwd: string };

async function checkGates(ctx: RunCtx, rules: readonly GateKey[]): Promise<Finding[]> {
  if (rules.length === 0) return [];
  const exempt = exemption(ctx.options.exempt, ctx.cwd);
  const changed = ctx.options.since !== undefined ? changedSince(ctx.options.since, ctx.cwd) : null;
  const accept = (file: string): boolean => commentExtensions.test(file);
  const files = (await collect(ctx.roots, accept, ctx.cwd)).filter((file) => accept(file) && (changed === null || changed.has(file)));
  const findings: Finding[] = [];
  for (const file of files) {
    const source = await readFile(file, "utf8");
    const context = { previous: ctx.options.since !== undefined ? sourceAt(ctx.options.since, file) : undefined, bin: source.startsWith("#!") && isBin(file) };
    for (const rule of rules) if (!exempt(file, rule)) findings.push(...gates[rule](file, source, context));
  }
  return findings;
}

export async function checkSource(roots: readonly string[], options: SourceOptions = {}): Promise<Finding[]> {
  const ctx: RunCtx = { roots, options, cwd: options.cwd ?? process.cwd() };
  const requested = options.rules ?? sourceRules.filter((rule) => !optInRules.includes(rule) && (rule !== "classes" || options.stylesheet !== undefined));
  const gated = await checkGates(ctx, requested.filter(isGate));
  const brand = requested.filter((rule) => !isGate(rule));
  return brand.length > 0 ? [...(await checkBrand(ctx, brand)), ...gated] : gated;
}

async function prepareClasses(files: readonly string[], ctx: RunCtx): Promise<{ tailwind: Tailwind; declared: { defined: Set<string>; vars: Set<string> } }> {
  if (ctx.options.stylesheet === undefined) throw new Error("The classes rule needs options.stylesheet, the site's Tailwind entry stylesheet");
  const tailwind = await loadTailwind(ctx.options.stylesheet, ctx.cwd);
  const declared = { defined: new Set<string>(), vars: new Set<string>() };
  const extra = ctx.options.defines !== undefined && ctx.options.defines.length > 0 ? await collect(ctx.options.defines, (file) => sourceExtensions.test(file), ctx.cwd) : [];
  for (const file of [...files, ...extra]) harvest(file, await readFile(file, "utf8"), declared.defined, declared.vars);
  return { tailwind, declared };
}

async function checkBrand(ctx: RunCtx, requested: readonly Rule[]): Promise<Finding[]> {
  const rules = requested.filter(isScanner);
  const exempt = exemption(ctx.options.exempt, ctx.cwd);
  const files = await collect(ctx.roots, (file) => sourceExtensions.test(file), ctx.cwd);
  const classCtx = requested.includes("classes") ? await prepareClasses(files, ctx) : null;
  const findings: Finding[] = [];
  for (const file of files) {
    const source = await readFile(file, "utf8");
    for (const rule of rules) if (!exempt(file, rule)) findings.push(...scanners[rule](file, source));
    if (classCtx !== null && !exempt(file, "classes")) findings.push(...classes(file, source, classCtx.tailwind, classCtx.declared));
  }
  return findings;
}

export async function checkHtml(dir: string, options: HtmlOptions = {}): Promise<Finding[]> {
  const cwd = options.cwd ?? process.cwd();
  const rules = new Set((options.rules ?? htmlRules).filter(isHtmlRule));
  const exempt = exemption(options.exempt, cwd);
  const files = await collect([dir], (file) => file.endsWith(".html"), cwd);
  const findings: Finding[] = [];
  for (const file of files) {
    const allowed = [...rules].filter((rule) => !exempt(file, rule));
    if (allowed.length > 0) findings.push(...checkPage(file, await readFile(file, "utf8"), new Set(allowed)));
  }
  return findings;
}

export { isLabel } from "./src/rules/labels.ts";
