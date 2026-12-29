import type { APIContext, MiddlewareHandler } from "astro";
import { isStaticAssetPath } from "@hmziqrs/brand-core/i18n/routing";
import { getTextDirection } from "$paraglide/runtime.js";

type ParaglideHandler = (input: { request: Request; locale: string }) => Response | Promise<Response>;

export type ParaglideMiddleware = (request: Request, handler: ParaglideHandler) => Response | Promise<Response>;

export type I18nMiddlewareOptions = {
  paraglide: ParaglideMiddleware;
  skip?: (pathname: string) => boolean;
  strategy?: "next-first" | "rewrite-first";
  hasOwnRoute?: (pathname: string) => boolean;
};

type Rewriter = Pick<APIContext, "rewrite">;

const NO_STATIC_PATH = "NoMatchingStaticPathFound";
const NO_PRERENDERED_ROUTE = /^Unexpectedly unable to find a component instance for route /;
const dirCache = new Map<string, "ltr" | "rtl">();

function dirOf(locale: string): "ltr" | "rtl" {
  let dir = dirCache.get(locale);
  if (!dir) {
    dir = getTextDirection(locale);
    dirCache.set(locale, dir);
  }
  return dir;
}

function isMissingRoute(error: unknown): boolean {
  return error instanceof Error && (error.name === NO_STATIC_PATH || NO_PRERENDERED_ROUTE.test(error.message));
}

async function rewriteOrNotFound(context: Rewriter, route: URL): Promise<Response> {
  const rewritten = await context.rewrite(route).catch((error: unknown) => {
    if (isMissingRoute(error)) return undefined;
    throw error;
  });
  if (rewritten && rewritten.status !== 404) return rewritten;
  if (rewritten) void rewritten.body?.cancel();
  const page = await context.rewrite("/404");
  return new Response(page.body, { status: 404, headers: page.headers });
}

export function createI18nMiddleware({
  paraglide,
  skip,
  strategy = "next-first",
  hasOwnRoute,
}: I18nMiddlewareOptions): MiddlewareHandler {
  const shouldSkip = skip ?? isStaticAssetPath;
  return (context, next) => {
    if (shouldSkip(context.url.pathname) || "locale" in context.locals) return next();
    const incoming = context.isPrerendered ? new Request(context.url) : context.request;
    return paraglide(incoming, async ({ request, locale }) => {
      Object.assign(context.locals, {
        locale,
        dir: dirOf(locale),
        originalPathname: context.url.pathname,
        originalPath: `${context.url.pathname}${context.url.search}`,
      });
      if (request.url === incoming.url) {
        context.request = request;
        return next();
      }
      const route = new URL(request.url);
      if (route.pathname === context.url.pathname) {
        context.request = request;
        return next();
      }
      if (strategy === "rewrite-first" || (hasOwnRoute && !hasOwnRoute(context.url.pathname))) {
        return rewriteOrNotFound(context, route);
      }
      const own = await next();
      if (own.status !== 404) return own;
      void own.body?.cancel();
      return rewriteOrNotFound(context, route);
    });
  };
}
