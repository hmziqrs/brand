import { formatNumber } from "./format.ts";

export type PluralTemplates = Partial<Record<Intl.LDMLPluralRule, string>>;

const COUNT = "{count}";

function sampleFor(rules: Intl.PluralRules, category: Intl.LDMLPluralRule): number | undefined {
  for (let n = 0; n <= 1000; n++) if (rules.select(n) === category) return n;
  return undefined;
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
  const rules = new Intl.PluralRules(locale);
  const out: PluralTemplates = {};
  for (const category of rules.resolvedOptions().pluralCategories) {
    const sample = sampleFor(rules, category);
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
    typeof templates === "string"
      ? templates
      : (templates[new Intl.PluralRules(locale).select(count)] ?? templates.other ?? "");
  return template.split(COUNT).join(formatNumber(count, locale));
}
