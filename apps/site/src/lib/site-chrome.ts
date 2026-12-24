import { readFileSync } from "node:fs";
import { join } from "node:path";
import { changelogSummary } from "@hmziqrs/brand-core/changelog";
import { localizedChrome, localizedHrefFor } from "@hmziqrs/brand-core/i18n/routing";
import { brandkit_kit_changelog_latest_release } from "$paraglide/messages/brandkit_kit_changelog_latest_release.js";
import { brandkit_pages_nav_changelog } from "$paraglide/messages/brandkit_pages_nav_changelog.js";
import { brandkit_pages_nav_docs } from "$paraglide/messages/brandkit_pages_nav_docs.js";
import { brandkit_pages_nav_privacy } from "$paraglide/messages/brandkit_pages_nav_privacy.js";
import { brandkit_pages_nav_terms } from "$paraglide/messages/brandkit_pages_nav_terms.js";
import { site_closing_recipe } from "$paraglide/messages/site_closing_recipe.js";
import { site_closing_rules } from "$paraglide/messages/site_closing_rules.js";
import { site_closing_title } from "$paraglide/messages/site_closing_title.js";
import { site_cta_build } from "$paraglide/messages/site_cta_build.js";
import { site_footer_col_kit } from "$paraglide/messages/site_footer_col_kit.js";
import { site_footer_col_legal } from "$paraglide/messages/site_footer_col_legal.js";
import { site_footer_col_site } from "$paraglide/messages/site_footer_col_site.js";
import { site_footer_link_components } from "$paraglide/messages/site_footer_link_components.js";
import { site_footer_link_rules_file } from "$paraglide/messages/site_footer_link_rules_file.js";
import { site_footer_link_source } from "$paraglide/messages/site_footer_link_source.js";
import { site_nav_blocks } from "$paraglide/messages/site_nav_blocks.js";
import { site_nav_icons } from "$paraglide/messages/site_nav_icons.js";
import { site_nav_media } from "$paraglide/messages/site_nav_media.js";
import { site_nav_promos } from "$paraglide/messages/site_nav_promos.js";
import { site_nav_recipe } from "$paraglide/messages/site_nav_recipe.js";
import { site_nav_rules } from "$paraglide/messages/site_nav_rules.js";
import { site_nav_stack } from "$paraglide/messages/site_nav_stack.js";
import { site_nav_tools } from "$paraglide/messages/site_nav_tools.js";
import { baseLocale, getLocale, locales } from "$paraglide/runtime.js";
import { links } from "#src/lib/links.ts";
import { hasLocalizedSitePath } from "#src/lib/locale-paths.ts";
import { root } from "#src/lib/repo-root.ts";
import site from "#src/site.ts";

type LocaleLocals = { locale?: string; originalPathname?: string };
type LabelFn = () => string;

const LABELS: Record<string, LabelFn> = {
  Docs: brandkit_pages_nav_docs,
  Recipe: site_nav_recipe,
  Rules: site_nav_rules,
  Stack: site_nav_stack,
  Icons: site_nav_icons,
  Media: site_nav_media,
  Promos: site_nav_promos,
  Blocks: site_nav_blocks,
  Tools: site_nav_tools,
  "Build your own": site_cta_build,
  "This site": site_footer_col_site,
  "The kit": site_footer_col_kit,
  "Small print": site_footer_col_legal,
  Components: site_footer_link_components,
  "Rules file": site_footer_link_rules_file,
  Changelog: brandkit_pages_nav_changelog,
  Source: site_footer_link_source,
  Privacy: brandkit_pages_nav_privacy,
  Terms: brandkit_pages_nav_terms,
};

function translate(label: string): string {
  return LABELS[label]?.() ?? label;
}

const { latest } = changelogSummary(readFileSync(join(root, "CHANGELOG.md"), "utf8"));

export function siteBasePath(pathname: string): string {
  const prefix = locales.find(
    (code) => code !== baseLocale && (pathname === `/${code}` || pathname.startsWith(`/${code}/`)),
  );
  if (!prefix) return pathname;
  const rest = pathname.slice(prefix.length + 1);
  return rest.startsWith("/") ? rest : `/${rest}`;
}

export function siteChrome(locals: LocaleLocals, pathname: string) {
  const locale = locals.locale ?? getLocale();
  const basePath = siteBasePath(pathname);
  const go = localizedHrefFor(locale, {
    locales,
    baseLocale,
    basePath: site.basePath,
    trailingSlash: site.trailingSlash,
  });
  const localizedHref = (href: string) => (hasLocalizedSitePath(href) ? go(href) : href);
  const { nav, footer } = localizedChrome(site, localizedHref);
  const localizedNav = {
    ...nav,
    links: nav.links.map((link) => ({ ...link, label: translate(link.label) })),
    cta: nav.cta ? { ...nav.cta, label: translate(nav.cta.label) } : undefined,
  };
  const localizedColumns = footer.columns.map((column) => ({
    ...column,
    title: translate(column.title),
    links: column.links.map((link) => ({ ...link, label: translate(link.label) })),
  }));
  const status = latest
    ? { label: `${brandkit_kit_changelog_latest_release()} ${latest.v}`, href: localizedHref("/changelog/") }
    : undefined;
  const closing = {
    title: site_closing_title(),
    next: [
      { label: site_closing_recipe(), href: localizedHref("/recipe/"), baseHref: "/recipe/" },
      { label: site_closing_rules(), href: localizedHref("/rules/"), baseHref: "/rules/" },
    ].filter((item) => item.baseHref !== basePath),
  };
  const switcherHref = (code: string) => {
    const target = hasLocalizedSitePath(basePath) ? basePath : "/";
    return localizedHrefFor(code, {
      locales,
      baseLocale,
      basePath: site.basePath,
      trailingSlash: site.trailingSlash,
    })(target);
  };
  return {
    locale,
    basePath,
    nav: localizedNav,
    footer: { ...footer, columns: localizedColumns, status },
    closing,
    switcherHref,
    links,
  };
}
