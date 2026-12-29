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

const CACHE_LIMIT = 128;
const maximizedCache = new Map<string, { language: string; script?: string } | null>();
const directionCache = new Map<string, TextDirection>();
const displayNamesCache = new Map<string, Intl.DisplayNames | null>();
const languageNameCache = new Map<string, string>();

function normalizeTag(locale: string): string {
  return locale.replaceAll("_", "-");
}

function maximized(locale: string): { language: string; script?: string } | undefined {
  const normalized = normalizeTag(locale);
  const hit = maximizedCache.get(normalized);
  if (hit !== undefined) return hit ?? undefined;
  let value: { language: string; script?: string } | null = null;
  try {
    const m = new Intl.Locale(normalized).maximize();
    value = { language: m.language, script: m.script };
  } catch {
    value = null;
  }
  if (maximizedCache.size >= CACHE_LIMIT) maximizedCache.clear();
  maximizedCache.set(normalized, value);
  return value ?? undefined;
}

export function localeLanguage(locale: string): string {
  const full = maximized(locale);
  if (full) return full.language;
  const sep = locale.search(/[-_]/);
  return (sep === -1 ? locale : locale.slice(0, sep)).toLowerCase();
}

export function textDirection(locale: string): TextDirection {
  const hit = directionCache.get(locale);
  if (hit !== undefined) return hit;
  let dir: TextDirection = "ltr";
  try {
    const normalized = normalizeTag(locale);
    const full = maximized(normalized);
    if (full?.script && RTL_SCRIPTS.has(full.script)) {
      dir = "rtl";
    } else {
      const tag = new Intl.Locale(normalized);
      const info =
        (
          tag as Intl.Locale & { getTextInfo?: () => { direction?: string }; textInfo?: { direction?: string } }
        ).getTextInfo?.() ?? (tag as Intl.Locale & { textInfo?: { direction?: string } }).textInfo;
      if (info?.direction === "rtl" || info?.direction === "ltr") dir = info.direction;
    }
  } catch {
    dir = "ltr";
  }
  if (directionCache.size >= CACHE_LIMIT) directionCache.clear();
  directionCache.set(locale, dir);
  return dir;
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
  const key = `${locale}\0${displayLocale}`;
  const hit = languageNameCache.get(key);
  if (hit !== undefined) return hit;
  const normalizedDisplay = normalizeTag(displayLocale);
  let names = displayNamesCache.get(normalizedDisplay);
  if (names === undefined) {
    try {
      names = new Intl.DisplayNames([normalizedDisplay], { type: "language", fallback: "code" });
    } catch {
      names = null;
    }
    if (displayNamesCache.size >= CACHE_LIMIT) displayNamesCache.clear();
    displayNamesCache.set(normalizedDisplay, names);
  }
  let result = locale;
  if (names) {
    try {
      result = names.of(normalizeTag(locale)) ?? locale;
    } catch {
      result = locale;
    }
  }
  if (languageNameCache.size >= CACHE_LIMIT) languageNameCache.clear();
  languageNameCache.set(key, result);
  return result;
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
