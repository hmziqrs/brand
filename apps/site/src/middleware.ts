import { createI18nMiddleware } from "#brand/i18n/middleware.ts";
import { paraglideMiddleware } from "$paraglide/server.js";

const EXACT_SKIPS = new Set(["/robots.txt", "/llms.txt", "/llms-full.txt", "/registry.json", "/site.webmanifest"]);
const PREFIX_SKIPS = ["/_brand/", "/_astro/", "/favicon", "/icon-", "/maskable-", "/apple-touch-icon"];

function skipNonHtml(pathname: string): boolean {
  if (EXACT_SKIPS.has(pathname)) return true;
  if (PREFIX_SKIPS.some((prefix) => pathname.startsWith(prefix))) return true;
  return pathname.endsWith(".md") || (pathname.startsWith("/sitemap-") && pathname.endsWith(".xml"));
}

export const onRequest = createI18nMiddleware({ paraglide: paraglideMiddleware, skip: skipNonHtml });
