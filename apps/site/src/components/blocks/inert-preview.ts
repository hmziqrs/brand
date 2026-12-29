import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const pagesRoot =
  [
    fileURLToPath(new URL("../../pages", import.meta.url)),
    join(process.cwd(), "src/pages"),
    join(process.cwd(), "apps/site/src/pages"),
  ].find((dir) => existsSync(dir)) ?? join(process.cwd(), "src/pages");
const PAGE_EXT = /\.(astro|md|mdx|js)$/;

function walkPages(dir: string, rel = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const nextRel = `${rel}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name === "raw") continue;
      out.push(...walkPages(join(dir, entry.name), nextRel));
    } else if (PAGE_EXT.test(entry.name)) {
      out.push(nextRel);
    }
  }
  return out;
}

const LINK_KEYS = new Set(["href", "url", "docsHref", "notesHref", "cv", "policy"]);

const escapeRegex = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const routePattern = (file: string): RegExp => {
  const route = file.replace(/\.(astro|md|mdx|ts|js)$/, "").replace(/\/index$/, "");
  const source = route
    .split(/(\[\.\.\.\w+\]|\[\w+\])/)
    .map((part) => (part.startsWith("[...") ? ".*" : part.startsWith("[") ? "[^/]+" : escapeRegex(part)))
    .join("");
  return new RegExp(`^${source}/?$`);
};

const routes = walkPages(pagesRoot).map(routePattern);

const isRealRoute = (href: string): boolean => {
  const path = href.split(/[?#]/)[0] ?? href;
  return routes.some((route) => route.test(path));
};

const withTrailingSlash = (href: string): string => {
  const [, path = "", rest = ""] = href.match(/^([^?#]*)(.*)$/) ?? [];
  return /\.[^/]+$/.test(path) || path.endsWith("/") ? href : `${path}/${rest}`;
};

type Scope = { ids: ReadonlySet<string>; anchorLinks: boolean };

const inertHref = (href: string, scope: Scope): string => {
  if (href.startsWith("#")) return href === "#" || scope.ids.has(href.slice(1)) ? href : "#";
  if (href.startsWith("/") && !href.startsWith("//")) return isRealRoute(href) ? withTrailingSlash(href) : "#";
  return href;
};

const collectIds = (value: unknown, ids: Set<string>): void => {
  if (typeof value === "string") {
    for (const match of value.matchAll(/\sid="([^"]+)"/g)) ids.add(match[1] ?? "");
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectIds(item, ids);
    return;
  }
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) collectIds(item, ids);
  }
};

const inertValue = (key: string | undefined, value: unknown, scope: Scope): unknown => {
  if (key === "files" && Array.isArray(value)) {
    return value.map((pair: unknown): unknown => {
      if (!Array.isArray(pair)) return pair;
      const items: unknown[] = pair;
      const [label, target, ...rest] = items;
      return typeof target === "string" ? [label, inertHref(target, scope), ...rest] : items;
    });
  }
  if (Array.isArray(value)) return value.map((item) => inertValue(undefined, item, scope));
  if (value && typeof value === "object") {
    const record = Object.fromEntries(
      Object.entries(value).map(([name, item]) => [name, inertValue(name, item, scope)]),
    );
    const { id, label } = record;
    const derived = scope.anchorLinks && typeof id === "string" && typeof label === "string" && !("href" in record);
    return derived && !scope.ids.has(id) ? { ...record, href: "#" } : record;
  }
  if (typeof value === "string" && key !== undefined && LINK_KEYS.has(key)) return inertHref(value, scope);
  return value;
};

const inertHtml = (html: string, scope: Scope): string =>
  html.replace(/\shref="([^"]*)"/g, (_, href: string) => ` href="${inertHref(href, scope)}"`);

export type PreviewFixture = {
  props?: Record<string, unknown>;
  slots?: Record<string, string>;
};

export function inertPreview(
  name: string,
  fixture: PreviewFixture | undefined,
): { props: Record<string, unknown>; slots: Record<string, string> } {
  const ids = new Set<string>();
  collectIds(fixture?.slots, ids);
  const anchorLinks = /^(Rail|PostContents)/.test(name) && fixture?.props?.driver !== "route";
  const scope: Scope = { ids, anchorLinks };
  const props = inertValue(undefined, fixture?.props ?? {}, scope) as Record<string, unknown>;
  const slots = Object.fromEntries(
    Object.entries(fixture?.slots ?? {}).map(([slot, html]) => [slot, inertHtml(html, scope)]),
  );
  return { props, slots };
}
