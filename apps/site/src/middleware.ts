import { isStaticAssetPath } from "@hmziqrs/brand-core/i18n/routing";
import { createI18nMiddleware } from "#brand/i18n/middleware.ts";
import { paraglideMiddleware } from "$paraglide/server.js";

function skipNonHtml(pathname: string): boolean {
  if (isStaticAssetPath(pathname)) return true;
  return pathname.endsWith(".md") || (pathname.startsWith("/sitemap-") && pathname.endsWith(".xml"));
}

export const onRequest = createI18nMiddleware({ paraglide: paraglideMiddleware, skip: skipNonHtml });
