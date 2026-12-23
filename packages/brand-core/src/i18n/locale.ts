const RTL_SCRIPTS = new Set([
  "Arab",
  "Aran",
  "Hebr",
  "Syre",
  "Syrj",
  "Syrn",
  "Thaa",
  "Syrc",
  "Nkoo",
  "Adlm",
  "Rohg",
  "Mand",
  "Samr",
  "Mend",
  "Yezi",
]);

export type TextDirection = "ltr" | "rtl";

function normalizeTag(locale: string): string {
  return locale.replaceAll("_", "-");
}

function maximized(locale: string): { language: string; script?: string } | undefined {
  try {
    return new Intl.Locale(normalizeTag(locale)).maximize();
  } catch {
    return undefined;
  }
}

export function localeLanguage(locale: string): string {
  try {
    return new Intl.Locale(normalizeTag(locale)).language;
  } catch {
    return locale.split(/[-_]/)[0]?.toLowerCase() ?? locale;
  }
}

export function textDirection(locale: string): TextDirection {
  try {
    const tag = new Intl.Locale(normalizeTag(locale));
    const script = tag.maximize().script;
    if (script && RTL_SCRIPTS.has(script)) return "rtl";
    const info =
      (
        tag as Intl.Locale & { getTextInfo?: () => { direction?: string }; textInfo?: { direction?: string } }
      ).getTextInfo?.() ?? (tag as Intl.Locale & { textInfo?: { direction?: string } }).textInfo;
    if (info?.direction === "rtl" || info?.direction === "ltr") return info.direction;
    return "ltr";
  } catch {
    return "ltr";
  }
}

export function messageLocales(locale: string): string[] {
  const normalized = normalizeTag(locale);
  const full = maximized(normalized);
  if (!full) return [locale];
  const shared = [full.language, `${full.language}-${full.script}`].filter(
    (tag) => maximized(tag)?.script === full.script,
  );
  return [...new Set([...shared, normalized])];
}

export function languageName(locale: string, displayLocale: string = locale): string {
  try {
    const names = new Intl.DisplayNames([normalizeTag(displayLocale)], { type: "language", fallback: "code" });
    return names.of(normalizeTag(locale)) ?? locale;
  } catch {
    return locale;
  }
}

export function endonym(locale: string): string {
  return languageName(locale, locale);
}

function sameLanguageAndScript(a: string, b: string): boolean {
  const left = maximized(a);
  const right = maximized(b);
  if (!left || !right) return localeLanguage(a) === localeLanguage(b);
  return left.language === right.language && left.script === right.script;
}

export function matchLocale<T extends string>(wanted: readonly string[], available: readonly T[]): T | undefined {
  const lower = available.map((locale) => normalizeTag(locale).toLowerCase());
  for (const candidate of wanted) {
    const exact = lower.indexOf(normalizeTag(candidate).toLowerCase());
    if (exact >= 0) return available[exact];
    const loose = available.findIndex((locale) => sameLanguageAndScript(candidate, locale));
    if (loose >= 0) return available[loose];
  }
  return undefined;
}
