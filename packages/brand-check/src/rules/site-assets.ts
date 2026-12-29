import type { BuildFiles } from "../build-files.ts";
import type { Finding } from "../types.ts";
import { attr, find, findAll, type Node } from "./dom.ts";
import { canonicalOf, reportOn, type Page } from "./page.ts";

export const missingAssetMessage =
  "path is not in the build output or _redirects; fix the path, add the file to the public folder, or add a redirect";
export const emptySearchMessage =
  "docs search has nothing to search; pass items to DocsSearch, or build the index with brand({ search: true }) and pagefind installed";

export const linkSlashMessage =
  "link and page disagree on the trailing slash, so the visitor is redirected or gets a 404; use the page's canonical path";
export const emptySearchListMessage =
  "docs search opens with an empty list; pass items={docsSearchItems(pages, locale, hrefFor)} to DocsSearch";

export type Site = { build: BuildFiles; origin: string | undefined; basePath: string };

const PLACEHOLDER_ORIGIN = "http://site.invalid";
const urlAttributes = ["src", "href", "poster", "xlink:href"] as const;
const outsideRels = new Set(["preconnect", "dns-prefetch", "sitemap"]);
const imageMetas = new Set(["og:image", "og:image:url", "og:image:secure_url", "twitter:image"]);
const nonPageTags = new Set(["base", "form"]);

export function siteOf(pages: readonly Page[], build: BuildFiles): Site {
  const home = pages.find((page) => page.path === "/" && !page.redirect);
  const canonical = home === undefined ? undefined : canonicalOf(home);
  return {
    build,
    origin: canonical?.origin,
    basePath: canonical?.pathname.replace(/\/+$/, "") ?? "",
  };
}

const srcsetUrls = (srcset: string): string[] =>
  srcset
    .split(/,(?=\s|\/|\.|https?:)/)
    .map((candidate) => candidate.trim().split(/\s+/)[0] ?? "")
    .filter((url) => url !== "");

function urlsIn(node: Node): string[] {
  if (nonPageTags.has(node.name ?? "")) return [];
  if (node.name === "meta") {
    const content = attr(node, "content");
    const name = attr(node, "property") ?? attr(node, "name") ?? "";
    return content !== undefined && imageMetas.has(name) ? [content] : [];
  }
  const rels = (attr(node, "rel") ?? "").split(/\s+/);
  if (node.name === "link" && rels.some((rel) => outsideRels.has(rel))) return [];
  const direct = urlAttributes.flatMap((name) => attr(node, name) ?? []);
  const sets = [attr(node, "srcset"), attr(node, "imagesrcset")].flatMap((set) => srcsetUrls(set ?? ""));
  return [...direct, ...sets].map((url) => url.trim()).filter((url) => url !== "" && !url.startsWith("#"));
}

function fastRootPath(url: string, basePath: string): string | null | undefined {
  if (!url.startsWith("/") || url.startsWith("//") || url.includes("\\")) return undefined;
  const cut = url.search(/[?#]/);
  const path = cut < 0 ? url : url.slice(0, cut);
  if (path.includes("/.") || path.includes("%") || /[\s\0-\x1f\x7f-\uffff]/.test(path)) return undefined;
  if (path.startsWith("/cdn-cgi/")) return null;
  if (basePath === "") return path;
  if (path === basePath) return "/";
  return path.startsWith(`${basePath}/`) ? path.slice(basePath.length) : null;
}

function sitePath(url: string, page: Page, site: Site): string | undefined {
  const fast = fastRootPath(url, site.basePath);
  if (fast !== undefined) return fast ?? undefined;
  const origin = site.origin ?? PLACEHOLDER_ORIGIN;
  const base = `${origin}${site.basePath}${page.path}`;
  if (!URL.canParse(url, base)) return undefined;
  const target = new URL(url, base);
  if (target.origin !== origin || target.pathname.startsWith("/cdn-cgi/")) return undefined;
  if (site.basePath === "") return target.pathname;
  if (target.pathname === site.basePath) return "/";
  return target.pathname.startsWith(`${site.basePath}/`) ? target.pathname.slice(site.basePath.length) : undefined;
}

function exists(path: string, site: Site, cache?: Map<string, boolean>): boolean {
  const cached = cache?.get(path);
  if (cached !== undefined) return cached;
  const ok =
    site.build.fileFor(path) !== undefined ||
    site.build.redirectFor(path) !== undefined ||
    (site.build.onDemand && !/\.[a-z0-9]+$/i.test(path));
  cache?.set(path, ok);
  return ok;
}

function hasUrlAttribs(node: Node): boolean {
  const a = node.attribs;
  if (a === undefined) return false;
  if (node.name === "meta") return a.content !== undefined;
  return (
    a.src !== undefined ||
    a.href !== undefined ||
    a.poster !== undefined ||
    a["xlink:href"] !== undefined ||
    a.srcset !== undefined ||
    a.imagesrcset !== undefined
  );
}

function scanPageAssets(page: Page, site: Site, cache: Map<string, boolean>, out: Finding[]): void {
  const checkNode = (node: Node): void => {
    if (hasUrlAttribs(node)) {
      const urls = urlsIn(node);
      const unique = urls.length > 1 ? new Set(urls) : urls;
      for (const url of unique) {
        const path = sitePath(url, page, site);
        if (path !== undefined && !exists(path, site, cache)) {
          out.push(
            reportOn(page, "missing-asset", {
              node,
              message: missingAssetMessage,
              snippet: `${node.name ?? ""} ${url}`,
            }),
          );
        }
      }
    }
    for (const child of node.children ?? []) {
      if (child.type !== "text" && child.name !== undefined) checkNode(child);
    }
  };
  checkNode(page.root);
}

export function missingAsset(pages: readonly Page[], site: Site): Finding[] {
  const cache = new Map<string, boolean>();
  const out: Finding[] = [];
  for (const page of pages) {
    if (page.document && !page.redirect) scanPageAssets(page, site, cache, out);
  }
  return out;
}

const slashless = (path: string): string => path.replace(/\/+$/, "");

function withOrigin(pages: readonly Page[], site: Site): Site {
  if (site.origin !== undefined) return site;
  for (const page of pages) {
    const canonical = page.redirect ? undefined : canonicalOf(page);
    const own = slashless(encodeURI(page.path));
    if (canonical === undefined || own === "" || !slashless(canonical.pathname).endsWith(own)) continue;
    return { ...site, origin: canonical.origin, basePath: slashless(canonical.pathname).slice(0, -own.length) };
  }
  return site;
}

function canonicalPaths(pages: readonly Page[], site: Site): Map<string, string> {
  const paths = new Map<string, string>();
  for (const page of pages) {
    const canonical = canonicalOf(page);
    if (page.redirect || canonical === undefined) continue;
    const path = sitePath(canonical.href, page, site);
    if (path !== undefined && slashless(path) !== "" && slashless(path) === slashless(encodeURI(page.path)))
      paths.set(slashless(path), path);
  }
  return paths;
}

export function linkSlash(pages: readonly Page[], found: Site): Finding[] {
  const site = withOrigin(pages, found);
  const canonical = canonicalPaths(pages, site);
  return pages
    .filter((page) => page.document && !page.redirect)
    .flatMap((page) =>
      findAll(page.root, (node) => node.name === "a").flatMap((node) => {
        const href = attr(node, "href")?.trim() ?? "";
        if (href === "" || href.startsWith("#") || href.startsWith("?")) return [];
        const path = sitePath(href, page, site);
        const wanted = path === undefined ? undefined : canonical.get(slashless(path));
        if (wanted === undefined || wanted === path) return [];
        return [
          reportOn(page, "link-slash", { node, message: linkSlashMessage, snippet: `${href} (canonical ${wanted})` }),
        ];
      }),
    );
}

type SearchList = "filled" | "empty" | "absent";

function searchList(panel: Node): SearchList {
  const list = attr(panel, "data-items");
  if (list === undefined) return "absent";
  try {
    const items: unknown = JSON.parse(list);
    return Array.isArray(items) && items.length === 0 ? "empty" : "filled";
  } catch {
    return "filled";
  }
}

function searchSnippet(index: string, indexed: boolean): string {
  if (indexed) return 'data-items="[]"';
  return index === "" ? "no items, no index" : `no items, and ${index} is not in the build`;
}

export function emptySearch(pages: readonly Page[], site: Site): Finding[] {
  return pages
    .filter((page) => !page.redirect)
    .flatMap((page) => {
      const panel = find(page.root, (n) => attr(n, "data-docs-search-panel") !== undefined);
      const list = panel === undefined ? "filled" : searchList(panel);
      if (panel === undefined || list === "filled") return [];
      const index = attr(panel, "data-index-url") ?? "";
      const path = index === "" ? undefined : sitePath(index, page, site);
      const indexed = index !== "" && (path === undefined || exists(path, site));
      if (indexed && list === "absent") return [];
      return [
        reportOn(page, "empty-search", {
          node: panel,
          message: indexed ? emptySearchListMessage : emptySearchMessage,
          snippet: searchSnippet(index, indexed),
          slot: "docs-search",
        }),
      ];
    });
}
