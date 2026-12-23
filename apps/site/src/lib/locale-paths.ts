import { baseLocale, locales } from "$paraglide/runtime.js";

export const localizedLocales: readonly string[] = locales.filter((locale) => locale !== baseLocale);

export const LOCALIZED_SITE_PATHS = [
  "/",
  "/recipe/",
  "/rules/",
  "/stack/",
  "/icons/",
  "/media/",
  "/promos/",
  "/privacy/",
  "/terms/",
  "/changelog/",
] as const;

const localizedPathSet: ReadonlySet<string> = new Set(LOCALIZED_SITE_PATHS);

export function hasLocalizedSitePath(path: string): boolean {
  const normalized = path.endsWith("/") ? path : `${path}/`;
  return localizedPathSet.has(normalized) || normalized === "/docs/" || normalized.startsWith("/docs/");
}

export function localeStaticPaths(): { params: { locale: string } }[] {
  return localizedLocales.map((locale) => ({ params: { locale } }));
}
