import { applyTrailingSlash, type TrailingSlash } from "../paths.ts";
import { matchLocale } from "./locale.ts";
import type { FooterColumn, NavCta, NavItem } from "../vocabulary.ts";
import { BRAND_BASE_LOCALE } from "./packs.ts";

export type LocaleRouting = {
  locales: readonly string[];
  baseLocale?: string;
  basePath?: string;
  trailingSlash?: TrailingSlash;
};

export type LocaleSite = {
  url: string;
  locale?: string;
  baseLocale?: string;
  basePath?: string;
  trailingSlash?: TrailingSlash;
};

export type LocaleAlternate = {
  locale: string;
  hreflang: string;
  href: string;
};

export type LocalizedAlternates = {
  canonical: string;
  xDefault: string;
  alternates: LocaleAlternate[];
};

export const AI_SEARCH_BOTS = ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot"] as const;
export const AI_TRAINING_BOTS = [
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Meta-ExternalAgent",
] as const;

export type RobotsAiPolicy = "allow" | "search-only" | "disallow";

export type RobotsGroup = {
  userAgent: string | readonly string[];
  allow?: string | readonly string[];
  disallow?: string | readonly string[];
};

export type SitemapEntry = {
  path: string;
  lastmod?: string;
  locales?: readonly string[];
  priority?: number;
  changefreq?: string;
  mdTwin?: boolean | readonly string[];
};

export type RobotsTextInput = {
  sitemapUrl?: string;
  sitemap?: string;
  disallow?: string | readonly string[];
  allow?: string | readonly string[];
  ai?: RobotsAiPolicy;
  groups?: readonly RobotsGroup[];
  extra?: string | readonly string[];
};

function robotList(value: string | readonly string[] | undefined): string[] {
  if (!value) return [];
  const list: readonly string[] = Array.isArray(value) ? (value as readonly string[]) : ([value] as string[]);
  return list
    .flatMap((item) => item.split(/\r?\n/))
    .map((item) => item.trim())
    .filter(Boolean);
}

function robotExtraLines(extra: string | readonly string[] | undefined): string[] {
  if (!extra) return [];
  const extras: readonly string[] = Array.isArray(extra) ? (extra as readonly string[]) : ([extra] as string[]);
  return extras.flatMap((item) => item.split(/\r?\n/)).filter((line) => line.trim() !== "");
}

function robotsGroupLines(group: RobotsGroup): string[] {
  const agents = robotList(group.userAgent);
  if (agents.length === 0) return [];
  const lines = agents.map((agent) => `User-agent: ${agent}`);
  lines.push(...robotList(group.allow).map((value) => `Allow: ${value}`));
  lines.push(...robotList(group.disallow).map((value) => `Disallow: ${value}`));
  return lines;
}

function customUserAgents(groups: readonly RobotsGroup[] | undefined): Set<string> {
  const seen = new Set<string>();
  for (const group of groups ?? []) {
    for (const agent of robotList(group.userAgent)) seen.add(agent.toLowerCase());
  }
  return seen;
}

function aiPolicyGroups(
  policy: RobotsAiPolicy,
  allow: readonly string[],
  disallow: readonly string[],
  overridden: ReadonlySet<string>,
): RobotsGroup[] {
  const search = AI_SEARCH_BOTS.filter((bot) => !overridden.has(bot.toLowerCase()));
  const training = AI_TRAINING_BOTS.filter((bot) => !overridden.has(bot.toLowerCase()));
  const allowedRules = { allow, disallow };
  const raw: RobotsGroup[] =
    policy === "allow"
      ? [
          { userAgent: search, ...allowedRules },
          { userAgent: training, ...allowedRules },
        ]
      : policy === "search-only"
        ? [
            { userAgent: search, ...allowedRules },
            { userAgent: training, disallow: "/" },
          ]
        : [
            { userAgent: search, disallow: "/" },
            { userAgent: training, disallow: "/" },
          ];
  return raw.filter((group) => group.userAgent.length > 0);
}

export function robotsText(input: RobotsTextInput): string {
  const lines = ["User-agent: *"];
  const rawAllow = robotList(input.allow);
  const disallow = robotList(input.disallow);
  const allow = rawAllow.length > 0 ? rawAllow : disallow.includes("/") ? [] : ["/"];
  lines.push(...allow.map((value) => `Allow: ${value}`));
  lines.push(...disallow.map((value) => `Disallow: ${value}`));
  lines.push(...robotExtraLines(input.extra));
  const overridden = customUserAgents(input.groups);
  const groups = [...(input.ai ? aiPolicyGroups(input.ai, allow, disallow, overridden) : []), ...(input.groups ?? [])];
  for (const group of groups) {
    const groupLines = robotsGroupLines(group);
    if (groupLines.length > 0) lines.push("", ...groupLines);
  }
  const sitemapUrl = input.sitemapUrl ?? input.sitemap;
  if (sitemapUrl) lines.push(`Sitemap: ${sitemapUrl}`);
  return `${lines.join("\n")}\n`;
}

function markdownTwinHref(href: string, basePath?: string): string {
  try {
    const url = new URL(href);
    const clean = url.pathname.replace(/\/+$/, "");
    const prefix = basePrefix(basePath);
    if (clean === "" || (prefix !== "" && clean === prefix)) {
      url.pathname = `${prefix}/index.md`;
    } else {
      url.pathname = /\.[a-z\d]+$/i.test(clean) ? clean.replace(/\.[a-z\d]+$/i, ".md") : `${clean}.md`;
    }
    url.search = "";
    url.hash = "";
    return url.href;
  } catch {
    return href;
  }
}

const SUFFIX = /[?#]/;

function splitSuffix(path: string): [string, string] {
  const at = path.search(SUFFIX);
  return at === -1 ? [path, ""] : [path.slice(0, at), path.slice(at)];
}

function rooted(path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}

function basePrefix(basePath: string | undefined): string {
  const trimmed = (basePath ?? "").trim().replace(/\/+$/, "");
  if (trimmed === "") return "";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function prefixedLocale(first: string | undefined, locales: readonly string[], baseLocale: string): string | undefined {
  const lower = (first ?? "").toLowerCase();
  if (lower === "" || lower === baseLocale.toLowerCase()) return undefined;
  return locales.find((locale) => locale.toLowerCase() === lower);
}

const STATIC_EXACT_PATHS = new Set([
  "/robots.txt",
  "/sitemap.xml",
  "/sitemap-index.xml",
  "/sitemap-0.xml",
  "/llms.txt",
  "/llms-full.txt",
  "/registry.json",
  "/site.webmanifest",
  "/version.json",
  "/og.png",
  "/favicon.ico",
  "/favicon.svg",
  "/favicon-light.svg",
  "/apple-touch-icon.png",
  "/maskable-512.png",
]);
const STATIC_FIRST_SEGMENTS = new Set([
  "_astro",
  "_app",
  "_brand",
  "pagefind",
  "og",
  "media",
  "promos",
  "covers",
  "fonts",
]);
const STATIC_BINARY_EXTS = new Set([
  ".jpg",
  ".jpeg",
  ".webp",
  ".avif",
  ".gif",
  ".svg",
  ".ico",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".css",
  ".js",
  ".mjs",
  ".map",
  ".wasm",
  ".webmanifest",
  ".pf_fragment",
  ".pf_index",
  ".pf_meta",
  ".pagefind",
]);

export function isStaticAssetPath(pathname: string): boolean {
  if (STATIC_EXACT_PATHS.has(pathname)) return true;
  const slash2 = pathname.indexOf("/", 1);
  const first = slash2 === -1 ? pathname.slice(1) : pathname.slice(1, slash2);
  if (STATIC_FIRST_SEGMENTS.has(first)) return true;
  if (
    first.startsWith("favicon") ||
    first.startsWith("icon-") ||
    first.startsWith("apple-touch-icon") ||
    first.startsWith("maskable-")
  ) {
    return true;
  }
  const dot = pathname.lastIndexOf(".");
  if (dot <= pathname.lastIndexOf("/")) return false;
  return STATIC_BINARY_EXTS.has(pathname.slice(dot).toLowerCase());
}

function firstSegment(path: string): [string | undefined, number] {
  const slash2 = path.indexOf("/", 1);
  return slash2 === -1 ? [path.slice(1) || undefined, path.length] : [path.slice(1, slash2) || undefined, slash2];
}

export function localeFromPath(pathname: string, locales: readonly string[], baseLocale = BRAND_BASE_LOCALE): string {
  const [first] = firstSegment(rooted(pathname));
  return prefixedLocale(first, locales, baseLocale) ?? baseLocale;
}

export function stripLocale(pathname: string, locales: readonly string[], baseLocale = BRAND_BASE_LOCALE): string {
  const path = rooted(pathname);
  const [route, suffix] = splitSuffix(path);
  const [first, end] = firstSegment(route);
  if (prefixedLocale(first, locales, baseLocale) === undefined) return path;
  const rest = end >= route.length ? "/" : route.slice(end);
  return `${rest}${suffix}`;
}

export function localizedPath(path: string, locale: string, routing: LocaleRouting): string {
  const baseLocale = routing.baseLocale ?? BRAND_BASE_LOCALE;
  const prefixBase = basePrefix(routing.basePath);
  const raw = rooted(path);
  const [rawRoute, rawSuffix] = splitSuffix(raw);
  const withoutBase =
    prefixBase && (rawRoute === prefixBase || rawRoute.startsWith(`${prefixBase}/`))
      ? rawRoute.slice(prefixBase.length) || "/"
      : rawRoute;
  const [route, suffix] = splitSuffix(`${stripLocale(withoutBase, routing.locales, baseLocale)}${rawSuffix}`);
  const prefix = locale === baseLocale ? "" : `/${locale}`;
  const tail = route === "/" ? prefix || "/" : `${prefix}${route}`;
  return applyTrailingSlash(`${prefixBase}${tail}${suffix}`, routing.trailingSlash);
}

export function localizedUrl(path: string, locale: string, url: string, routing: LocaleRouting): string {
  return `${url.replace(/\/+$/, "")}${localizedPath(path, locale, routing)}`;
}

export function localizedHrefFor(
  locale: string,
  routing: LocaleRouting,
  docPages?: Readonly<Record<string, unknown>>,
): (href: string) => string {
  const baseLocale = routing.baseLocale ?? BRAND_BASE_LOCALE;
  return (href: string): string => {
    if (!href.startsWith("/") || href.startsWith("//")) return href;
    const path = href.replace(/[?#].*$/, "");
    if (path === "/docs" || path.startsWith("/docs/")) {
      const slug = path.slice("/docs".length).replace(/^\/|\/$/g, "");
      if (slug && docPages && !docPages[slug]) return localizedPath(href, baseLocale, routing);
    }
    return localizedPath(href, locale, routing);
  };
}

export function localizedLinkHref(href: string, locale: string, routing: LocaleRouting): string {
  const baseLocale = routing.baseLocale ?? BRAND_BASE_LOCALE;
  if (locale === baseLocale || !href.startsWith("/") || href.startsWith("//"))
    return applyTrailingSlash(href, routing.trailingSlash);
  const [route] = splitSuffix(href);
  if (isStaticAssetPath(route) || /\.[a-z][a-z\d]*$/i.test(route)) return href;
  const base = basePrefix(routing.basePath);
  const inBase = base !== "" && (route === base || route.startsWith(`${base}/`));
  const [first] = firstSegment(inBase ? route.slice(base.length) || "/" : route);
  if (prefixedLocale(first, routing.locales, baseLocale) !== undefined)
    return applyTrailingSlash(href, routing.trailingSlash);
  return localizedPath(href, locale, routing);
}

export type ChromeSite = {
  nav: readonly NavItem[];
  cta?: NavCta;
  footer: { columns: readonly FooterColumn[] };
};

export type LocalizedChrome = {
  nav: { href: string; links: NavItem[]; cta?: NavCta };
  footer: { href: string; columns: FooterColumn[] };
};

export function localizedChrome(site: ChromeSite, go: (href: string) => string): LocalizedChrome {
  const linked = <T extends { href: string }>(link: T): T => ({ ...link, href: go(link.href) });
  return {
    nav: {
      href: go("/"),
      links: site.nav.map((item) => ({
        ...item,
        href: item.href ? go(item.href) : undefined,
        children: item.children?.map(linked),
      })),
      cta: site.cta ? linked(site.cta) : undefined,
    },
    footer: {
      href: go("/"),
      columns: site.footer.columns.map((column) => ({ ...column, links: column.links.map(linked) })),
    },
  };
}

export function localizeMarkdownLinks<T>(value: T, localize: (href: string) => string): T {
  if (typeof value === "string")
    return value.replace(/\]\((\/[^)\s]*)\)/g, (_, href: string) => `](${localize(href)})`) as T;
  if (Array.isArray(value))
    return (value as unknown[]).map((item: unknown) => localizeMarkdownLinks(item, localize)) as T;
  if (value !== null && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        localizeMarkdownLinks(item, localize),
      ]),
    ) as T;
  return value;
}

export function localizedAlternates(path: string, locales: readonly string[], site: LocaleSite): LocalizedAlternates {
  const baseLocale = site.baseLocale ?? BRAND_BASE_LOCALE;
  const routing = { locales, baseLocale, basePath: site.basePath, trailingSlash: site.trailingSlash };
  const href = (locale: string) => localizedUrl(path, locale, site.url, routing);
  const fallback = locales.includes(baseLocale) ? baseLocale : (locales[0] ?? baseLocale);
  const own = site.locale !== undefined && locales.includes(site.locale) ? site.locale : fallback;
  return {
    canonical: href(own),
    xDefault: href(fallback),
    alternates: locales.map((locale) => ({ locale, hreflang: locale, href: href(locale) })),
  };
}

export function suggestLocale(
  languages: readonly string[],
  current: string,
  locales: readonly string[],
): string | undefined {
  const match = matchLocale(languages, locales);
  return match === undefined || match === current ? undefined : match;
}

const XML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => XML_ESCAPES[char] ?? char);
}

export function sitemapIndex(
  site: Pick<LocaleSite, "url" | "basePath">,
  files: readonly string[] = ["/sitemap-0.xml"],
): string {
  const root = `${site.url.replace(/\/+$/, "")}${basePrefix(site.basePath)}`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...files.map((file) => `  <sitemap><loc>${escapeXml(`${root}${rooted(file)}`)}</loc></sitemap>`),
    "</sitemapindex>",
    "",
  ].join("\n");
}

function mdTwinAlternates(
  alternates: readonly LocaleAlternate[],
  mdTwin: SitemapEntry["mdTwin"],
  basePath?: string,
): string[] {
  if (!mdTwin) return [];
  const selected = Array.isArray(mdTwin)
    ? alternates.filter((alternate) => mdTwin.includes(alternate.locale))
    : alternates;
  return selected.map(
    (alternate) =>
      `    <xhtml:link rel="alternate" type="text/markdown" hreflang="${alternate.hreflang}" href="${escapeXml(markdownTwinHref(alternate.href, basePath))}" />`,
  );
}

export function localizedSitemap(
  entries: readonly SitemapEntry[],
  locales: readonly string[],
  site: LocaleSite,
): string {
  const urls: string[] = [];
  for (const entry of entries) {
    const set = entry.locales ?? locales;
    const group = localizedAlternates(entry.path, set, site);
    const sharedLinks = [
      ...group.alternates.map(
        (alternate) =>
          `    <xhtml:link rel="alternate" hreflang="${alternate.hreflang}" href="${escapeXml(alternate.href)}" />`,
      ),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(group.xDefault)}" />`,
      ...mdTwinAlternates(group.alternates, entry.mdTwin, site.basePath),
    ];
    const metaLines: string[] = [];
    if (entry.lastmod) metaLines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
    if (entry.changefreq) metaLines.push(`    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`);
    if (entry.priority !== undefined) metaLines.push(`    <priority>${escapeXml(String(entry.priority))}</priority>`);
    for (const alternate of group.alternates) {
      urls.push(
        ["  <url>", `    <loc>${escapeXml(alternate.href)}</loc>`, ...sharedLinks, ...metaLines, "  </url>"].join("\n"),
      );
    }
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}
