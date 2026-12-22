import type { Finding } from "../types.ts";
import { canonicalOf, isErrorPage, metaOf, reportOn, titleOf, type Page } from "./page.ts";

const bare = (path: string): string => path.replace(/\/+$/, "") || "/";

export const uniqueTitleMessage =
  "two indexable pages share a <title>; name what is different in each, or mark one noindex";
export const sharedOgMessage =
  "page uses the home page's social image; pass its own image in head.image, or generate one per page";

function indexable(page: Page, basePath: string): boolean {
  if (!page.document || page.redirect || isErrorPage(page)) return false;
  if (/\bnoindex\b|\bnone\b/i.test(metaOf(page, "robots") ?? "")) return false;
  const canonical = canonicalOf(page);
  return canonical === undefined || bare(canonical.pathname) === bare(`${basePath}${page.path}`);
}

export function uniqueTitle(pages: readonly Page[], basePath: string): Finding[] {
  const first = new Map<string, Page>();
  return pages
    .filter((page) => indexable(page, basePath))
    .flatMap((page) => {
      const title = titleOf(page);
      if (title === "") return [];
      const key = `${page.lang}\0${title}`;
      const original = first.get(key);
      if (original === undefined) {
        first.set(key, page);
        return [];
      }
      return [
        reportOn(page, "unique-title", {
          message: uniqueTitleMessage,
          snippet: `"${title}" is also the title of ${original.path}`,
        }),
      ];
    });
}

export function sharedOg(pages: readonly Page[], basePath: string): Finding[] {
  const home = pages.find((page) => page.path === "/" && !page.redirect);
  const image = home === undefined ? undefined : metaOf(home, "og:image");
  if (home === undefined || image === undefined) return [];
  const isHome = (page: Page): boolean => page === home || page.path === `/${page.lang}/`;
  return pages
    .filter((page) => !isHome(page) && indexable(page, basePath) && metaOf(page, "og:image") === image)
    .map((page) => reportOn(page, "shared-og", { message: sharedOgMessage, snippet: image }));
}
