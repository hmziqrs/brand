import type { APIContext, MiddlewareHandler } from "astro";
import { getTextDirection } from "$paraglide/runtime.js";

type ParaglideHandler = (input: { request: Request; locale: string }) => Response | Promise<Response>;

export type ParaglideMiddleware = (request: Request, handler: ParaglideHandler) => Response | Promise<Response>;

export type I18nMiddlewareOptions = {
  paraglide: ParaglideMiddleware;
  skip?: (pathname: string) => boolean;
};

type Rewriter = Pick<APIContext, "rewrite">;

const NO_STATIC_PATH = "NoMatchingStaticPathFound";
const NO_PRERENDERED_ROUTE = /^Unexpectedly unable to find a component instance for route /;

function isMissingRoute(error: unknown): boolean {
  return error instanceof Error && (error.name === NO_STATIC_PATH || NO_PRERENDERED_ROUTE.test(error.message));
}

async function rewriteOrNotFound(context: Rewriter, route: URL): Promise<Response> {
  const rewritten = await context.rewrite(route).catch((error: unknown) => {
    if (isMissingRoute(error)) return undefined;
    throw error;
  });
  if (rewritten && rewritten.status !== 404) return rewritten;
  const page = await context.rewrite("/404");
  return new Response(page.body, { status: 404, headers: page.headers });
}

export function createI18nMiddleware({ paraglide, skip }: I18nMiddlewareOptions): MiddlewareHandler {
  return (context, next) => {
    if (skip?.(context.url.pathname) || "locale" in context.locals) return next();
    const incoming = context.isPrerendered ? new Request(context.url) : context.request;
    return paraglide(incoming, async ({ request, locale }) => {
      Object.assign(context.locals, {
        locale,
        dir: getTextDirection(locale),
        originalPathname: context.url.pathname,
        originalPath: `${context.url.pathname}${context.url.search}`,
      });
      const route = new URL(request.url);
      if (route.pathname === context.url.pathname) {
        context.request = request;
        return next();
      }
      const own = await next();
      if (own.status !== 404) return own;
      return rewriteOrNotFound(context, route);
    });
  };
}
