import { isStaticAssetPath } from "@hmziqrs/brand-core/i18n/routing";
import { getTextDirection } from "$paraglide/runtime.js";

type ParaglideHandler = (input: { request: Request; locale: string }) => Response | Promise<Response>;

export type ParaglideMiddleware = (request: Request, handler: ParaglideHandler) => Response | Promise<Response>;

export type I18nHandleOptions = {
  paraglide: ParaglideMiddleware;
  skip?: (pathname: string) => boolean;
};

type HandleEvent = { url: URL; request: Request };

type ResolveOptions = {
  transformPageChunk?: (input: { html: string; done: boolean }) => string | undefined;
};

const dirCache = new Map<string, "ltr" | "rtl">();

function dirOf(locale: string): "ltr" | "rtl" {
  let dir = dirCache.get(locale);
  if (!dir) {
    dir = getTextDirection(locale);
    dirCache.set(locale, dir);
  }
  return dir;
}

export function createI18nHandle({ paraglide, skip }: I18nHandleOptions) {
  const shouldSkip = skip ?? isStaticAssetPath;
  return <E extends HandleEvent>({
    event,
    resolve,
  }: {
    event: E;
    resolve: (event: E, options?: ResolveOptions) => Response | Promise<Response>;
  }): Response | Promise<Response> => {
    if (shouldSkip(event.url.pathname)) return resolve(event);
    return paraglide(event.request, ({ request, locale }) => {
      event.request = request;
      const dir = dirOf(locale);
      let pending = true;
      return resolve(event, {
        transformPageChunk: ({ html }) => {
          if (!pending) return html;
          const next = html.replace("%lang%", locale).replace("%dir%", dir);
          if (!next.includes("%lang%") && !next.includes("%dir%")) pending = false;
          return next;
        },
      });
    });
  };
}
