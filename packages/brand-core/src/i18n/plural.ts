import { formatNumber } from "./format.ts";

export type PluralTemplates = Partial<Record<Intl.LDMLPluralRule, string>>;

const COUNT = "{count}";
const rulesCache = new Map<string, Intl.PluralRules>();
const sampleCache = new Map<string, ReadonlyMap<Intl.LDMLPluralRule, number>>();
const CACHE_LIMIT = 64;

function pluralRules(locale: string): Intl.PluralRules {
  let rules = rulesCache.get(locale);
  if (!rules) {
    if (rulesCache.size >= CACHE_LIMIT) rulesCache.clear();
    rules = new Intl.PluralRules(locale);
    rulesCache.set(locale, rules);
  }
  return rules;
}

function samplesFor(locale: string, rules: Intl.PluralRules): ReadonlyMap<Intl.LDMLPluralRule, number> {
  let map = sampleCache.get(locale);
  if (!map) {
    const categories = rules.resolvedOptions().pluralCategories;
    const found = new Map<Intl.LDMLPluralRule, number>();
    for (let n = 0; n <= 1000 && found.size < categories.length; n++) {
      const cat = rules.select(n);
      if (!found.has(cat)) found.set(cat, n);
    }
    if (sampleCache.size >= CACHE_LIMIT) sampleCache.clear();
    sampleCache.set(locale, found);
    map = found;
  }
  return map;
}

function withCountSlot(text: string, display: string): string {
  const digits = new RegExp(display.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
  return text.replace(digits, (match, offset: number, source: string) => {
    const before = source.charAt(offset - 1);
    const after = source.charAt(offset + match.length);
    return !/\d/.test(before) && !/\d/.test(after) ? COUNT : match;
  });
}

function templateOf(text: string, sample: number, locale: string): string {
  return withCountSlot(text, formatNumber(sample, locale, { maximumFractionDigits: 0 }));
}

export function splitAtCount(text: string, count: number, locale: string): [before: string, after: string] | undefined {
  for (const display of [formatNumber(count, locale), String(count)]) {
    const at = withCountSlot(text, display).indexOf(COUNT);
    if (at >= 0) return [text.slice(0, at), text.slice(at + display.length)];
  }
  return undefined;
}

export function pluralTemplates(render: (count: number) => string, locale: string): PluralTemplates {
  const rules = pluralRules(locale);
  const samples = samplesFor(locale, rules);
  const out: PluralTemplates = {};
  for (const category of rules.resolvedOptions().pluralCategories) {
    const sample = samples.get(category);
    if (sample !== undefined) out[category] = templateOf(render(sample), sample, locale);
  }
  return out;
}

export function pluralTemplatesAttr(render: (count: number) => string, locale: string): string {
  return JSON.stringify(pluralTemplates(render, locale));
}

function parse(source: string | PluralTemplates | undefined): string | PluralTemplates {
  if (source === undefined) return "";
  if (typeof source !== "string") return source;
  if (!source.startsWith('{"')) return source;
  try {
    return JSON.parse(source) as PluralTemplates;
  } catch {
    return source;
  }
}

export function pickPlural(source: string | PluralTemplates | undefined, count: number, locale: string): string {
  const templates = parse(source);
  const template =
    typeof templates === "string" ? templates : (templates[pluralRules(locale).select(count)] ?? templates.other ?? "");
  return template.split(COUNT).join(formatNumber(count, locale));
}
