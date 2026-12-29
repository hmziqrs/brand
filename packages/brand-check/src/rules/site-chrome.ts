import type { Finding } from "../types.ts";
import { attr, clip, closest, find, findAll, hasSlot, insideSlot, squash, textOf, type Node } from "./dom.ts";
import { canonicalOf, reportOn, siteFooter, siteHeader, type Page } from "./page.ts";

type Link = { label: string; href: string };
type Chrome = {
  header?: { links: Link[]; cta: Link[]; brand: string };
  footer?: { variant: string; backdrop: string; columns: { title: string; links: Link[] }[] };
};
type Aspect = { name: string; fix: string; of: (chrome: Chrome, labels: boolean) => string | undefined };

const phoneMenu = new Set(["nav-bar-phone"]);

const linkText = (link: Link, labels: boolean): string => (labels ? `${link.label} ${link.href}` : link.href).trim();
const linksText = (links: readonly Link[], labels: boolean): string =>
  links.map((link) => linkText(link, labels)).join(", ");

const siteFix = "set it once in site.ts and drop the per-page prop";

const aspects: readonly Aspect[] = [
  {
    name: "header links",
    fix: `${siteFix} (nav)`,
    of: ({ header }, labels) => header && linksText(header.links, labels),
  },
  {
    name: "header CTA",
    fix: `${siteFix} (cta)`,
    of: ({ header }, labels) => header && linksText(header.cta, labels),
  },
  {
    name: "header wordmark and maker",
    fix: `${siteFix} (wordmark, maker)`,
    of: ({ header }, labels) => (labels ? header?.brand : undefined),
  },
  {
    name: "footer variant",
    fix: "pass the same footer variant from one shared layout",
    of: ({ footer }) => footer?.variant,
  },
  {
    name: "footer backdrop",
    fix: "pass the same footer backdrop from one shared layout",
    of: ({ footer }) => footer?.backdrop,
  },
  {
    name: "footer columns",
    fix: `${siteFix} (footer.columns)`,
    of: ({ footer }, labels) =>
      footer?.columns
        .map((column) => `${labels ? column.title : ""} [${linksText(column.links, labels)}]`.trim())
        .join(" "),
  },
];

function hrefReader(origin: string | undefined, langs: ReadonlySet<string>): (href: string) => string {
  return (href) => {
    const local = origin !== undefined && href.startsWith(`${origin}/`) ? href.slice(origin.length) : href;
    if (!local.startsWith("/") || local.startsWith("//")) return local;
    const [path = "", ...rest] = local.split(/(?=[?#])/);
    const segments = path.split("/").filter((segment) => segment !== "");
    if (langs.has((segments[0] ?? "").toLowerCase())) segments.shift();
    return `/${segments.join("/")}${rest.join("")}`;
  };
}

function chromeOf(page: Page, readHref: (href: string) => string): Chrome {
  const linkOf = (node: Node): Link => ({
    label: squash(textOf(node)),
    href: readHref(attr(node, "href") ?? ""),
  });
  const header = siteHeader(page);
  const footer = siteFooter(page);
  return {
    ...(header !== undefined ? { header: headerOf(header, linkOf) } : {}),
    ...(footer !== undefined ? { footer: footerOf(footer, linkOf) } : {}),
  };
}

function headerOf(header: Node, linkOf: (node: Node) => Link): NonNullable<Chrome["header"]> {
  const desktop = (node: Node): boolean => !insideSlot(node, phoneMenu);
  const links = findAll(
    header,
    (n) => (hasSlot(n, "navigation-menu-link") || hasSlot(n, "navigation-menu-trigger")) && desktop(n),
  );
  const cta = findAll(
    header,
    (n) => n.name === "a" && hasSlot(n, "button") && attr(n, "data-variant") === "default" && desktop(n),
  );
  const wordmark = find(header, (n) => hasSlot(n, "wordmark"));
  const brand = closest(wordmark, (n) => n.name === "a") ?? wordmark;
  const parts = brand === undefined ? [] : (brand.children ?? []).map((child) => squash(textOf(child)));
  return {
    links: links.map(linkOf),
    cta: cta.map(linkOf),
    brand: parts.filter((part) => part !== "").join(" "),
  };
}

function footerOf(footer: Node, linkOf: (node: Node) => Link): NonNullable<Chrome["footer"]> {
  const nav = find(footer, (n) => hasSlot(n, "footer-columns"));
  const columns = (nav?.children ?? []).filter((child) => child.type === "tag");
  return {
    variant: attr(footer, "data-variant") ?? "none",
    backdrop: attr(footer, "data-backdrop") ?? "none",
    columns: columns.map((column) => {
      const title = find(column, (n) => /^h[1-6]$/.test(n.name ?? ""));
      return {
        title: title === undefined ? "" : squash(textOf(title)),
        links: findAll(column, (n) => n.name === "a").map(linkOf),
      };
    }),
  };
}

const localeOf = (page: Page): string | undefined => {
  const segment = page.path.split("/")[1]?.toLowerCase() ?? "";
  return segment !== "" && (segment === page.lang || segment === page.lang.split("-")[0]) ? segment : undefined;
};

type Reference = { chrome: Chrome; page: Page; labels: boolean };

function missingParts(page: Page, chrome: Chrome, home: Chrome): Finding[] {
  const parts = ["header", "footer"] as const;
  return parts
    .filter((part) => home[part] !== undefined && chrome[part] === undefined)
    .map((part) =>
      reportOn(page, "site-chrome", {
        message: `page has no site ${part}; render it through the shared SiteLayout, or exempt the page from site-chrome in brand.config`,
        snippet: `no ${part === "header" ? "nav-bar" : "site-footer"}`,
      }),
    );
}

function differences(page: Page, chrome: Chrome, reference: Reference): Finding[] {
  return aspects.flatMap((aspect) => {
    const own = aspect.of(chrome, reference.labels);
    const expected = aspect.of(reference.chrome, reference.labels);
    if (own === undefined || expected === undefined || own === expected) return [];
    const node = aspect.name.startsWith("header") ? siteHeader(page) : siteFooter(page);
    return [
      reportOn(page, "site-chrome", {
        node,
        message: `${aspect.name} differ from ${reference.page.path}; ${aspect.fix}`,
        snippet: `${clip(own === "" ? "none" : own)} (home: ${expected === "" ? "none" : expected})`,
      }),
    ];
  });
}

export function siteChrome(pages: readonly Page[]): Finding[] {
  const real = pages.filter((page) => page.document && !page.redirect);
  const home = real.find((page) => siteHeader(page) !== undefined && siteFooter(page) !== undefined);
  if (home === undefined) return [];
  const locales = new Set(real.flatMap((page) => localeOf(page) ?? []));
  const readHref = hrefReader(canonicalOf(home)?.origin, locales);
  const chromes = new Map(real.map((page) => [page, chromeOf(page, readHref)]));
  const byPath = new Map<string, Page>();
  for (const page of real) if (!byPath.has(page.path)) byPath.set(page.path, page);
  const homeChrome = chromes.get(home) ?? {};
  const referenceFor = (page: Page): Reference => {
    const locale = localeOf(page);
    if (locale === undefined || locale === localeOf(home)) return { chrome: homeChrome, page: home, labels: true };
    const localeHome = byPath.get(`/${locale}/`);
    const chrome = localeHome === undefined ? undefined : chromes.get(localeHome);
    if (localeHome === undefined || localeHome === page || chrome?.header === undefined)
      return { chrome: homeChrome, page: home, labels: false };
    return { chrome, page: localeHome, labels: true };
  };
  return real.flatMap((page) => {
    const chrome = chromes.get(page) ?? {};
    return [
      ...missingParts(page, chrome, homeChrome),
      ...(page === home ? [] : differences(page, chrome, referenceFor(page))),
    ];
  });
}
