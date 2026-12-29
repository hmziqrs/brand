import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

export type I18nLevel = "error" | "warning";

export interface I18nFinding {
  level: I18nLevel;
  code: string;
  message: string;
  file?: string;
  key?: string;
  locale?: string;
}

export interface I18nOptions {
  cwd?: string;
  project?: string;
  outdir?: string;
  strict?: boolean;
  allow?: readonly string[];
  terms?: readonly string[];
}

type Variant = { declarations?: string[]; selectors?: string[]; match?: Record<string, string> };
type Value = string | Variant[];
type Catalog = Record<string, Value>;
type Kind = "brand" | "override" | "project";
type Source = { kind: Kind; pattern: string; file: string; locale: string; data: Catalog };
type SettingsLike = {
  locales?: readonly string[];
  modules?: readonly string[];
  "plugin.inlang.messageFormat"?: { pathPattern?: string | string[] };
};
type Settings = {
  baseLocale?: string;
  locales?: string[];
  modules?: string[];
  "plugin.inlang.messageFormat"?: { pathPattern?: string | string[] };
};
type Ctx = {
  base: string;
  locales: string[];
  sources: Source[];
  mergedByLocale: Map<string, Catalog>;
  english: Catalog;
  brandKeys: Set<string>;
  allow: Set<string>;
  terms: Set<string>;
  push: (finding: I18nFinding) => void;
};

const BRAND_PREFIX = "brandkit_";
const BRAND_BASE = "en";
const BRAND_PATTERN = /(^|\/)brand-core\/messages\/([a-z]+)\/\{locale\}\.json$/;
const OVERRIDE_PATTERN = /(^|\/)messages\/brand\/\{locale\}\.json$/;
const BRAND_PLUGIN = /(^|\/)brand-core\/dist\/inlang-plugin\.js$/;
const NUMERIC_INPUT =
  /^(?:count|n|num|minutes|hours|days|weeks|months|years|seconds|items|pages|posts|results|digits)$/i;
const DEFAULT_ALLOW = [
  "GitHub",
  "LinkedIn",
  "RSS",
  "RSS feed",
  "hmziq",
  "X",
  "you@example.com",
  "Ada Lovelace",
  "Markdown",
  "npm",
  "Bun",
  "JSON",
  "CSS",
  "HTML",
  "SVG",
  "PDF",
  "OK",
  "QR",
  "Onest",
  "Doto",
  "JetBrains Mono",
  "Noto Sans Arabic",
  "Ledgerline",
  "tunnel",
];

function endonyms(locales: readonly string[]): string[] {
  return locales.flatMap((locale) => {
    try {
      return [new Intl.DisplayNames([locale], { type: "language" }).of(locale) ?? locale];
    } catch {
      return [];
    }
  });
}

const kindOf = (pattern: string): Kind =>
  BRAND_PATTERN.test(pattern) ? "brand" : OVERRIDE_PATTERN.test(pattern) ? "override" : "project";

function readJson<T>(file: string): T | undefined {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch {
    return undefined;
  }
}

function catalog(file: string): Catalog {
  const data = readJson<Record<string, unknown>>(file) ?? {};
  const out: Catalog = {};
  for (const [key, value] of Object.entries(data)) if (key !== "$schema") out[key] = value as Value;
  return out;
}

function patternsOf(settings: SettingsLike): string[] {
  const raw = settings["plugin.inlang.messageFormat"]?.pathPattern ?? [];
  return (typeof raw === "string" ? [raw] : raw).map((pattern) => pattern.replace(/\\/g, "/"));
}

const usesBrandPlugin = (settings: SettingsLike): boolean =>
  (settings.modules ?? []).some((entry) => BRAND_PLUGIN.test(entry));

const messageLocalesCache = new Map<string, string[]>();

export function messageLocales(locale: string): string[] {
  const hit = messageLocalesCache.get(locale);
  if (hit !== undefined) return hit;
  let result: string[];
  try {
    const { language, script } = new Intl.Locale(locale).maximize();
    const shared = [language, `${language}-${script}`].filter(
      (tag) => new Intl.Locale(tag).maximize().script === script,
    );
    result = [...new Set([...shared, locale])];
  } catch {
    result = [locale];
  }
  messageLocalesCache.set(locale, result);
  return result;
}

type MessageFile = { pattern: string; file: string; locale: string };

function messageFiles(base: string, settings: SettingsLike): MessageFile[] {
  const sourcesOf = usesBrandPlugin(settings) ? messageLocales : (locale: string) => [locale];
  return (settings.locales ?? []).flatMap((locale) =>
    sourcesOf(locale).flatMap((source) =>
      patternsOf(settings).flatMap((pattern) => {
        const file = resolve(base, pattern.replace("{locale}", source));
        return existsSync(file) ? [{ pattern, file, locale }] : [];
      }),
    ),
  );
}

function loadSources(base: string, settings: SettingsLike): Source[] {
  return messageFiles(base, settings).map((found) => ({
    ...found,
    kind: kindOf(found.pattern),
    data: catalog(found.file),
  }));
}

function brandEnglish(base: string, patterns: readonly string[]): Catalog {
  const out: Catalog = {};
  for (const pattern of patterns.filter((candidate) => BRAND_PATTERN.test(candidate))) {
    const file = resolve(base, pattern.replace("{locale}", BRAND_BASE));
    Object.assign(out, catalog(file));
  }
  return out;
}

function mergedByLocale(sources: readonly Source[]): Map<string, Catalog> {
  const out = new Map<string, Catalog>();
  for (const source of sources) {
    let cat = out.get(source.locale);
    if (cat === undefined) {
      cat = {};
      out.set(source.locale, cat);
    }
    Object.assign(cat, source.data);
  }
  return out;
}

export function placeholdersIn(text: string): string[] {
  return [...text.matchAll(/\{\s*([A-Za-z_][\w]*)\s*\}/g)].map((match) => match[1] ?? "");
}

function texts(value: Value): string[] {
  if (typeof value === "string") return [value];
  return value.flatMap((variant) => Object.values(variant.match ?? {}));
}

function declared(value: Value): Set<string> {
  if (typeof value === "string") return new Set(placeholdersIn(value));
  const inputs = value
    .flatMap((variant) => variant.declarations ?? [])
    .flatMap((decl) => /^input\s+(\w+)/.exec(decl)?.[1] ?? []);
  return new Set(inputs);
}

function selectorInputs(value: Value): Set<string> {
  if (typeof value === "string") return new Set();
  const out = new Set<string>();
  for (const variant of value) {
    for (const decl of variant.declarations ?? []) {
      const local = /^local\s+\w+\s*=\s*(\w+)\s*:/.exec(decl)?.[1];
      if (local) out.add(local);
    }
    for (const sel of variant.selectors ?? []) out.add(sel);
  }
  return out;
}

function locals(value: Value): Set<string> {
  if (typeof value === "string") return new Set();
  return new Set(
    value.flatMap((variant) => variant.declarations ?? []).flatMap((decl) => /^local\s+(\w+)/.exec(decl)?.[1] ?? []),
  );
}

const sameSet = (a: Set<string>, b: Set<string>): boolean => a.size === b.size && [...a].every((item) => b.has(item));
const listed = (set: Set<string>): string => [...set].sort().join(", ") || "none";

function parityIssues(value: Value, english: Value): string[] {
  const want = declared(english);
  const have = declared(value);
  const issues: string[] = [];
  if (!sameSet(want, have)) issues.push(`inputs ${listed(have)} differ from English ${listed(want)}`);
  const known = new Set([...have, ...locals(value)]);
  const selectors = selectorInputs(value);
  for (const text of texts(value)) {
    const used = new Set(placeholdersIn(text));
    const unknown = [...used].filter((name) => !known.has(name));
    if (unknown.length) issues.push(`"${text}" uses unknown ${unknown.join(", ")}`);
    const dropped = [...have].filter((name) => !selectors.has(name) && !used.has(name));
    if (typeof value !== "string" && dropped.length) issues.push(`a variant drops ${dropped.join(", ")}: "${text}"`);
  }
  return issues;
}

function checkParity(ctx: Ctx): void {
  for (const source of ctx.sources) {
    if (source.kind === "project") continue;
    for (const [key, value] of Object.entries(source.data)) {
      const english = ctx.english[key];
      if (english === undefined && source.kind === "brand")
        ctx.push({
          level: "error",
          code: "orphan",
          key,
          locale: source.locale,
          file: source.file,
          message: "brand key is missing from English",
        });
      if (english === undefined) continue;
      for (const issue of parityIssues(value, english))
        ctx.push({
          level: "error",
          code: "placeholders",
          key,
          locale: source.locale,
          file: source.file,
          message: issue,
        });
    }
  }
}

const categoriesCache = new Map<string, string[]>();

function categoriesOf(locale: string): string[] {
  const hit = categoriesCache.get(locale);
  if (hit !== undefined) return hit;
  let result: string[];
  try {
    result = [...new Intl.PluralRules(locale).resolvedOptions().pluralCategories];
  } catch {
    result = ["other"];
  }
  categoriesCache.set(locale, result);
  return result;
}

function missingForms(variant: Variant, need: readonly string[]): string[] {
  if (!(variant.declarations ?? []).some((decl) => /:\s*plural\b/.test(decl))) return [];
  const have = new Set(Object.keys(variant.match ?? {}).map((match) => match.split("=").pop() ?? ""));
  return need.filter((category) => !have.has(category) && !have.has("*"));
}

function checkPlurals(ctx: Ctx): void {
  for (const source of ctx.sources) {
    const need = [...new Set([...categoriesOf(source.locale), "other"])];
    for (const [key, value] of Object.entries(source.data)) {
      if (typeof value === "string") continue;
      const missing = [...new Set(value.flatMap((variant) => missingForms(variant, need)))];
      if (missing.length)
        ctx.push({
          level: "error",
          code: "plurals",
          key,
          locale: source.locale,
          file: source.file,
          message: `plural forms missing: ${missing.join(", ")}`,
        });
    }
  }
}

function checkCoverage(ctx: Ctx, strict: boolean): void {
  for (const locale of ctx.locales) {
    const have = ctx.mergedByLocale.get(locale) ?? {};
    const missing = [...ctx.brandKeys].filter((key) => have[key] === undefined);
    if (!missing.length) continue;
    const isBase = locale === ctx.base;
    ctx.push({
      level: isBase || strict ? "error" : "warning",
      code: isBase ? "base-missing" : "missing",
      locale,
      message: `${missing.length} brand messages missing in ${locale}${isBase ? " (the base locale renders their raw ids)" : " (they fall back silently)"}: ${missing.slice(0, 12).join(", ")}${missing.length > 12 ? ", ..." : ""}`,
    });
  }
}

function checkNumeric(ctx: Ctx): void {
  for (const source of ctx.sources) {
    if (source.locale === ctx.base) continue;
    for (const [key, value] of Object.entries(source.data)) {
      if (typeof value !== "string") continue;
      const numeric = placeholdersIn(value).filter((name) => NUMERIC_INPUT.test(name));
      if (numeric.length)
        ctx.push({
          level: "warning",
          code: "numeric",
          key,
          locale: source.locale,
          file: source.file,
          message: `{${numeric.join("}, {")}} looks like a count; make it a plural message`,
        });
    }
  }
}

function checkPlacement(ctx: Ctx): void {
  for (const source of ctx.sources) {
    for (const key of Object.keys(source.data)) {
      if (source.kind === "override" && key.startsWith(BRAND_PREFIX) && !ctx.brandKeys.has(key))
        ctx.push({
          level: "warning",
          code: "orphan",
          key,
          locale: source.locale,
          file: source.file,
          message: "overrides a brand message the brand packs no longer have",
        });
      if (source.kind === "project" && key.startsWith(BRAND_PREFIX))
        ctx.push({
          level: "error",
          code: "brand-key",
          key,
          locale: source.locale,
          file: source.file,
          message: "brandkit_* keys belong only in messages/brand/{locale}.json",
        });
    }
  }
}

function checkRegions(ctx: Ctx, base: string, patterns: readonly string[]): void {
  const brandPatterns = patterns.filter((pattern) => BRAND_PATTERN.test(pattern));
  for (const locale of ctx.locales) {
    if (!locale.includes("-") || !brandPatterns.length) continue;
    if (!messageLocales(locale).some((source) => source !== locale)) continue;
    const exact = brandPatterns.some((pattern) => existsSync(resolve(base, pattern.replace("{locale}", locale))));
    const language = locale.split("-")[0] ?? locale;
    const loose = brandPatterns.some((pattern) => existsSync(resolve(base, pattern.replace("{locale}", language))));
    if (!exact && loose && !ctx.locales.includes(language))
      ctx.push({
        level: "warning",
        code: "region",
        locale,
        message: `brand ships "${language}" but not "${locale}", so ${locale} falls back to the base locale. Use @hmziqrs/brand-core/dist/inlang-plugin.js in "modules", which gives a locale its language's messages.`,
      });
  }
}

function moduleVersion(base: string, entry: string): number | undefined {
  if (/^https?:/.test(entry)) return Number(/@(\d+)/.exec(entry)?.[1] ?? Number.NaN);
  let dir = dirname(resolve(base, entry));
  for (let i = 0; i < 5; i++) {
    const pkg = readJson<{ name?: string; version?: string }>(join(dir, "package.json"));
    if (pkg?.name === "@inlang/plugin-message-format") return Number(pkg.version?.split(".")[0]);
    dir = dirname(dir);
  }
  return undefined;
}

const CONFIGS = [
  "vite.config.ts",
  "vite.config.js",
  "vite.config.mjs",
  "astro.config.ts",
  "astro.config.mjs",
  "astro.config.js",
  "paraglide.config.js",
  "paraglide.config.ts",
];

function checkPlugin(ctx: Ctx, settings: Settings, base: string): void {
  const own = (settings.modules ?? []).find((entry) => BRAND_PLUGIN.test(entry));
  if (own && existsSync(resolve(base, own))) return;
  const plugin = (settings.modules ?? []).find((entry) => /plugin-message-format/.test(entry));
  const version = plugin ? moduleVersion(base, plugin) : undefined;
  if (!plugin || version === undefined || !(version >= 4))
    ctx.push({
      level: "error",
      code: "plugin",
      message: "use @inlang/plugin-message-format v4 or later in project.inlang modules",
    });
}

function checkOrder(ctx: Ctx, patterns: readonly string[]): void {
  const lastBrand = patterns.reduce((at, pattern, index) => (BRAND_PATTERN.test(pattern) ? index : at), -1);
  const firstOther = patterns.findIndex((pattern) => !BRAND_PATTERN.test(pattern));
  const override = patterns.findIndex((pattern) => OVERRIDE_PATTERN.test(pattern));
  const firstProject = patterns.findIndex((pattern) => kindOf(pattern) === "project");
  if (lastBrand < 0)
    ctx.push({
      level: "error",
      code: "order",
      message: "pathPattern lists no @hmziqrs/brand-core/messages/<pack>/{locale}.json pack",
    });
  else if (firstOther >= 0 && firstOther < lastBrand)
    ctx.push({
      level: "error",
      code: "order",
      message:
        "pathPattern must list the brand packs first, then messages/brand/{locale}.json, then the project's files",
    });
  if (override >= 0 && firstProject >= 0 && firstProject < override)
    ctx.push({
      level: "error",
      code: "order",
      message: "messages/brand/{locale}.json must come before the project's own message files",
    });
}

function outputIssue(text: string): string | undefined {
  const structure = /outputStructure\s*:\s*["'`]([\w-]+)/.exec(text)?.[1];
  if (structure && structure !== "message-modules")
    return `outputStructure is "${structure}"; brand components import one module per message, so pin "message-modules"`;
  if (/paraglideVitePlugin\s*\(/.test(text) && !structure)
    return 'pin outputStructure: "message-modules" (or use brandI18n from @hmziqrs/brand-core/vite, which pins it)';
  return undefined;
}

function checkOutput(ctx: Ctx, base: string): void {
  for (const name of CONFIGS) {
    const file = join(base, name);
    if (!existsSync(file)) continue;
    const message = outputIssue(readFileSync(file, "utf8"));
    if (message) ctx.push({ level: "error", code: "output", file, message });
  }
}

const NON_LATIN_LETTER = /(?!\p{sc=Latin})\p{L}/u;

const scriptPatternCache = new Map<string, RegExp | undefined>();

export function scriptPattern(locale: string): RegExp | undefined {
  if (scriptPatternCache.has(locale)) return scriptPatternCache.get(locale);
  let pattern: RegExp | undefined;
  try {
    const script = new Intl.Locale(locale).maximize().script;
    pattern = script && !script.startsWith("Lat") ? NON_LATIN_LETTER : undefined;
  } catch {
    pattern = undefined;
  }
  scriptPatternCache.set(locale, pattern);
  return pattern;
}

const letters = /\p{L}/u;
const strip = (text: string): string => text.replace(/\{[^}]*\}/g, " ").trim();

function untranslated(
  text: string,
  english: string,
  script: RegExp | undefined,
  allow: Set<string>,
): string | undefined {
  const clean = strip(text);
  if (!letters.test(clean) || allow.has(clean) || /^(?:https?:|mailto:|[\w.+-]+@[\w.-]+$)/.test(clean))
    return undefined;
  const cleanEnglish = strip(english);
  if (clean === cleanEnglish && letters.test(cleanEnglish)) return "is the same as English";
  if (script && !script.test(clean)) return "is written only in Latin letters";
  return undefined;
}

function checkTranslated(ctx: Ctx): void {
  const base = ctx.mergedByLocale.get(ctx.base) ?? {};
  for (const source of ctx.sources) {
    if (source.locale === ctx.base) continue;
    const script = scriptPattern(source.locale);
    for (const [key, value] of Object.entries(source.data)) {
      const english = base[key] ?? ctx.english[key];
      if (english === undefined) continue;
      const englishTexts = texts(english);
      const fallbackEnglish = englishTexts.at(-1) ?? "";
      const why = texts(value)
        .map((text, index) => untranslated(text, englishTexts[index] ?? fallbackEnglish, script, ctx.allow))
        .find(Boolean);
      if (why)
        ctx.push({
          level: "warning",
          code: "untranslated",
          key,
          locale: source.locale,
          file: source.file,
          message: `translation ${why}`,
        });
    }
  }
}

const term = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[.…:!?،؟。？！]+$/u, "")
    .trim();

function isSplitTitleHalf(key: string, english: Record<string, unknown>): boolean {
  const half = /^(.+_title_)([ab])$/.exec(key);
  return half !== null && `${half[1]}${half[2] === "a" ? "b" : "a"}` in english;
}

function checkGlossary(ctx: Ctx): void {
  for (const locale of ctx.locales) {
    if (locale === BRAND_BASE) continue;
    const have = ctx.mergedByLocale.get(locale) ?? {};
    const byTerm = new Map<string, Map<string, string[]>>();
    for (const [key, english] of Object.entries(ctx.english)) {
      const translated = have[key];
      if (typeof english !== "string" || typeof translated !== "string") continue;
      if (isSplitTitleHalf(key, ctx.english)) continue;
      const words = term(english);
      if (!words || words.split(/\s+/).length > 3 || ctx.terms.has(words)) continue;
      const seen = byTerm.get(words) ?? new Map<string, string[]>();
      seen.set(term(translated), [...(seen.get(term(translated)) ?? []), key]);
      byTerm.set(words, seen);
    }
    for (const [words, seen] of byTerm)
      if (seen.size > 1)
        ctx.push({
          level: "warning",
          code: "glossary",
          locale,
          message: `"${words}" has ${seen.size} translations: ${[...seen].map(([text, keys]) => `${text} (${keys.join(", ")})`).join("; ")}`,
        });
  }
}

const arabicScriptCache = new Map<string, boolean>();

function writesArabicScript(locale: string): boolean {
  const hit = arabicScriptCache.get(locale);
  if (hit !== undefined) return hit;
  let result = false;
  try {
    result = /^Ara[bn]$/.test(new Intl.Locale(locale).maximize().script ?? "");
  } catch {
    result = false;
  }
  arabicScriptCache.set(locale, result);
  return result;
}

function checkPunctuation(ctx: Ctx): void {
  for (const source of ctx.sources) {
    if (!writesArabicScript(source.locale)) continue;
    for (const [key, value] of Object.entries(source.data)) {
      const bad = texts(value).find((text) => /[\p{sc=Arab}][^{}]*[?,;]|[?,;][^{}]*[\p{sc=Arab}]/u.test(strip(text)));
      if (bad)
        ctx.push({
          level: "warning",
          code: "punctuation",
          key,
          locale: source.locale,
          file: source.file,
          message: `use Arabic punctuation (، ؟ ؛) in "${bad}"`,
        });
    }
  }
}

type MessageSettings = { locales?: string[]; "plugin.inlang.messageFormat"?: { pathPattern?: string | string[] } };

export type MessageState = { inputs: string; output: string };

export const stampFile = (projectDir: string): string => join(projectDir, "cache", "brand-messages.json");

function hashFiles(base: string, files: readonly string[]): string {
  const hash = createHash("sha256");
  for (const file of files) hash.update(relative(base, file)).update("\0").update(readFileSync(file)).update("\0");
  return hash.digest("hex");
}

export function messageState(projectDir: string, outdir: string): MessageState {
  const base = dirname(projectDir);
  const settingsFile = join(projectDir, "settings.json");
  const settings = JSON.parse(readFileSync(settingsFile, "utf8")) as MessageSettings;
  const raw = settings["plugin.inlang.messageFormat"]?.pathPattern ?? [];
  const messages = (typeof raw === "string" ? [raw] : raw)
    .flatMap((pattern) => (settings.locales ?? []).map((locale) => resolve(base, pattern.replace("{locale}", locale))))
    .filter((file) => existsSync(file));
  const compiled = join(outdir, "messages");
  const names = existsSync(compiled)
    ? readdirSync(compiled)
        .filter((name) => name.endsWith(".js"))
        .toSorted()
    : [];
  return {
    inputs: hashFiles(base, [settingsFile, ...messages]),
    output: hashFiles(
      outdir,
      names.map((name) => join(compiled, name)),
    ),
  };
}

function newestOutput(outdir: string): number {
  const compiled = join(outdir, "messages");
  const files = existsSync(compiled) ? readdirSync(compiled).map((name) => join(compiled, name)) : [];
  return Math.max(...[join(outdir, "runtime.js"), ...files].map((file) => statSync(file).mtimeMs));
}

function checkStale(ctx: Ctx, base: string, outdir: string | undefined, projectDir: string): void {
  const candidates = outdir ? [outdir] : ["src/lib/paraglide", "src/paraglide"];
  const dir = candidates
    .map((candidate) => resolve(base, candidate))
    .find((candidate) => existsSync(join(candidate, "runtime.js")));
  if (!dir) return;
  const stale = (message: string) => ctx.push({ level: "error", code: "stale", file: dir, message });
  const stamp = readJson<Record<string, MessageState>>(stampFile(projectDir))?.[relative(base, dir)];
  if (stamp) {
    const now = messageState(projectDir, dir);
    if (stamp.output === now.output) {
      if (stamp.inputs !== now.inputs)
        stale("message files changed after the last build; run the build (the check never rewrites them)");
      return;
    }
  }
  const built = newestOutput(dir);
  const newer = ctx.sources.filter((source) => statSync(source.file).mtimeMs > built + 1000);
  if (newer.length)
    stale(
      `compiled messages are older than ${newer.length} message file(s); run the build (the check never rewrites them). If this stays, delete ${relative(process.cwd(), dir) || dir} and build`,
    );
}

export async function checkI18n(options: I18nOptions = {}): Promise<I18nFinding[]> {
  const cwd = options.cwd ?? process.cwd();
  const projectDir = resolve(cwd, options.project ?? "project.inlang");
  const findings: I18nFinding[] = [];
  const settings = readJson<Settings>(join(projectDir, "settings.json"));
  if (!settings) return [{ level: "error", code: "project", message: `no ${join(projectDir, "settings.json")}` }];
  const base = dirname(projectDir);
  const patterns = patternsOf(settings);
  const locales = settings.locales ?? [];
  const english = brandEnglish(base, patterns);
  const sources = loadSources(base, settings);
  const ctx: Ctx = {
    base: settings.baseLocale ?? locales[0] ?? BRAND_BASE,
    locales,
    sources,
    mergedByLocale: mergedByLocale(sources),
    english,
    brandKeys: new Set(Object.keys(english)),
    allow: new Set([...DEFAULT_ALLOW, ...endonyms(locales), ...(options.allow ?? [])]),
    terms: new Set((options.terms ?? []).map(term)),
    push: (finding) => findings.push(finding),
  };
  checkPlugin(ctx, settings, base);
  checkOrder(ctx, patterns);
  checkOutput(ctx, base);
  checkCoverage(ctx, options.strict === true);
  checkParity(ctx);
  checkPlurals(ctx);
  checkNumeric(ctx);
  checkPlacement(ctx);
  if (!usesBrandPlugin(settings)) checkRegions(ctx, base, patterns);
  checkTranslated(ctx);
  checkGlossary(ctx);
  checkPunctuation(ctx);
  checkStale(ctx, base, options.outdir, projectDir);
  await Promise.resolve();
  return findings;
}

export function i18nFailed(findings: readonly I18nFinding[], strict = false): boolean {
  return findings.some((finding) => finding.level === "error" || (strict && finding.level === "warning"));
}
