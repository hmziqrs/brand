import { baseLocale, locales } from "./site-index";

export const localizedLocales: readonly string[] = locales.filter((locale) => locale !== baseLocale);

export async function localePaths<T extends object>(
  paramsFor: (locale: string) => Promise<T[]> | T[],
): Promise<{ params: T & { locale: string } }[]> {
  const perLocale = await Promise.all(
    localizedLocales.map(async (locale) =>
      (await paramsFor(locale)).map((params) => ({ params: { ...params, locale } })),
    ),
  );
  return perLocale.flat();
}
