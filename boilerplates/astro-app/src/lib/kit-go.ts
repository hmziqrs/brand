import { localizedHrefFor } from "@hmziqrs/brand-core/i18n/routing";
import { docsForLocale } from "@hmziqrs/brand-core/docs-reference";
import { baseLocale, getLocale, locales } from "$paraglide/runtime.js";
import siteConfig from "../site";
import { docsSite } from "./docs-site";

export async function kitGo(locals: { locale?: string }) {
  const locale = locals.locale ?? getLocale();
  return localizedHrefFor(
    locale,
    { locales, baseLocale, basePath: siteConfig.basePath },
    docsForLocale(await docsSite(), locale).pages,
  );
}
