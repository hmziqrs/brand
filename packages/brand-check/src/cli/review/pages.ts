import { find, attr, findAll, hasSlot } from "../../rules/dom.ts";
import { pageOf, siteHeader, type Page } from "../../rules/page.ts";

export type PageKind = "home" | "docs" | "blog-index" | "blog-post" | "changelog" | "404";
export type Target = { name: string; url: string; path: string; notFound: boolean };
export type Found = { targets: Target[]; missing: PageKind[]; usesKit: boolean };

const TIMEOUT_MS = 20_000;
const MAX_TRIES = 5;
const NOT_FOUND_PATH = "/hmziq-brand-review-missing-page/";

const docsPath = /^\/(?:docs|documentation|guides?)\/[^/]+/;
const docsIndex = /^\/(?:docs|documentation|guides?)\/?$/;
const blogIndex = /^\/(?:blog|posts|writing|articles)\/?$/;
const blogPost =
  /^\/(?:blog|posts|writing|articles)\/(?!(?:tags?|category|categories|page|authors?|\d+)(?:\/|$))[^/]+\/?$/;
const changelogPath = /^\/(?:changelog|releases)\/?$/;

export const kindLabels: Readonly<Record<PageKind, string>> = {
  home: "Home",
  docs: "Docs page",
  "blog-index": "Blog index",
  "blog-post": "Blog post",
  changelog: "Changelog",
  "404": "404 page",
};

const kinds: readonly PageKind[] = ["home", "docs", "blog-index", "blog-post", "changelog", "404"];

async function load(url: string): Promise<{ status: number; page: Page; text: string }> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  const text = await response.text();
  return { status: response.status, page: pageOf("/", "/index.html", text), text };
}

const locations = (xml: string): string[] => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1] ?? "");
const pathnameOf = (url: string, base: string): string[] =>
  URL.canParse(url, base) ? [new URL(url, base).pathname] : [];

async function sitemapPaths(base: string): Promise<string[]> {
  for (const name of ["sitemap-index.xml", "sitemap.xml"]) {
    const index = await load(`${base}/${name}`).catch(() => undefined);
    if (index === undefined || index.status !== 200 || !index.text.includes("<loc>")) continue;
    const listed = locations(index.text);
    if (!index.text.includes("<sitemapindex")) return listed.flatMap((url) => pathnameOf(url, base));
    const maps = await Promise.all(
      listed
        .flatMap((url) => pathnameOf(url, base))
        .map((path) => load(new URL(path, base).href).catch(() => undefined)),
    );
    return maps.flatMap((map) => locations(map?.text ?? "")).flatMap((url) => pathnameOf(url, base));
  }
  return [];
}

const linkPaths = (page: Page, base: string): string[] =>
  findAll(page.root, (n) => n.name === "a")
    .flatMap((node) => attr(node, "href") ?? [])
    .filter((href) => URL.canParse(href, `${base}/`) && new URL(href, `${base}/`).origin === new URL(base).origin)
    .flatMap((href) => pathnameOf(href, `${base}/`));

export async function findPages(base: string, built: readonly string[] | undefined): Promise<Found> {
  const home = await load(`${base}/`);
  if (home.status !== 200) throw new Error(`${base}/ answered ${home.status}`);
  const basePath = new URL(base).pathname.replace(/\/+$/, "");
  const inside = (paths: readonly string[]): string[] =>
    paths.flatMap((path) => (path.startsWith(`${basePath}/`) ? [path.slice(basePath.length)] : []));
  const links = inside(linkPaths(home.page, base));
  const navLinks = inside(siteHeader(home.page) === undefined ? [] : headerPaths(home.page, base));
  const paths = [...new Set([...navLinks, ...inside(built ?? (await sitemapPaths(base))), ...links])];
  const target = (name: string, path: string): Target => ({ name, path, url: `${base}${path}`, notFound: false });

  const firstReal = async (...tests: RegExp[]): Promise<string | undefined> => {
    const candidates = tests.flatMap((test) => paths.filter((path) => test.test(path))).slice(0, MAX_TRIES);
    for (const path of candidates) {
      const loaded = await load(`${base}${path}`).catch(() => undefined);
      if (loaded?.status === 200 && !loaded.page.redirect) return path;
    }
    return undefined;
  };

  const [docs, index, post, changelog, missing] = await Promise.all([
    firstReal(docsPath, docsIndex),
    firstReal(blogIndex),
    firstReal(blogPost),
    firstReal(changelogPath),
    load(`${base}${NOT_FOUND_PATH}`).catch(() => undefined),
  ]);
  const homeIsBlog = find(home.page.root, (n) => hasSlot(n, "post-list")) !== undefined && post !== undefined;
  const picked: Record<PageKind, string | undefined> = {
    home: "/",
    docs,
    "blog-index": index ?? (homeIsBlog ? "/" : undefined),
    "blog-post": post,
    changelog,
    "404": missing?.status === 404 && missing.page.document ? NOT_FOUND_PATH : undefined,
  };
  return {
    targets: kinds.flatMap((kind) => {
      const path = picked[kind];
      return path === undefined ? [] : [{ ...target(kind, path), notFound: kind === "404" }];
    }),
    missing: kinds.filter((kind) => picked[kind] === undefined),
    usesKit: siteHeader(home.page) !== undefined,
  };
}

function headerPaths(page: Page, base: string): string[] {
  const header = siteHeader(page);
  return header === undefined ? [] : linkPaths({ ...page, root: header }, base);
}
