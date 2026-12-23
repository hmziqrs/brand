import { endonym, textDirection } from "@hmziqrs/brand-core/i18n/locale";
import { brandkit_common_language } from "$paraglide/messages/brandkit_common_language.js";
import { brandkit_common_menu } from "$paraglide/messages/brandkit_common_menu.js";
import { brandkit_kit_changelog_latest_release } from "$paraglide/messages/brandkit_kit_changelog_latest_release.js";
import { brandkit_kit_footer_family } from "$paraglide/messages/brandkit_kit_footer_family.js";
import { brandkit_kit_nav_github } from "$paraglide/messages/brandkit_kit_nav_github.js";
import { brandkit_kit_nav_skip } from "$paraglide/messages/brandkit_kit_nav_skip.js";
import { brandkit_kit_theme_toggle } from "$paraglide/messages/brandkit_kit_theme_toggle.js";
import { brandkit_pages_nav_changelog } from "$paraglide/messages/brandkit_pages_nav_changelog.js";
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
import { site_nav_media } from "$paraglide/messages/site_nav_media.js";
import { site_nav_promos } from "$paraglide/messages/site_nav_promos.js";
import { site_nav_recipe } from "$paraglide/messages/site_nav_recipe.js";
import { site_nav_rules } from "$paraglide/messages/site_nav_rules.js";
import { site_nav_stack } from "$paraglide/messages/site_nav_stack.js";
import { baseLocale, locales } from "$paraglide/runtime.js";
import { links } from "#src/lib/links.ts";

export type SiteLocale = (typeof locales)[number];

type MessageFn = (inputs: Record<string, never>, options: { locale: SiteLocale }) => string;

export const LOCALE_STORAGE_KEY = "hmziq-locale";

const NAV_LABELS: Readonly<Record<string, MessageFn>> = {
  "/recipe/": site_nav_recipe,
  "/rules/": site_nav_rules,
  "/stack/": site_nav_stack,
  "/media/": site_nav_media,
  "/promos/": site_nav_promos,
};

const CLOSING_LABELS: Readonly<Record<string, MessageFn>> = {
  "/recipe/": site_closing_recipe,
  "/rules/": site_closing_rules,
};

const FOOTER_COLUMN_LABELS: readonly MessageFn[] = [site_footer_col_site, site_footer_col_kit, site_footer_col_legal];

const FOOTER_LINK_LABELS: Readonly<Record<string, MessageFn>> = {
  ...NAV_LABELS,
  [links.pieces]: site_footer_link_components,
  [links.rules]: site_footer_link_rules_file,
  "/changelog/": brandkit_pages_nav_changelog,
  [links.github]: site_footer_link_source,
  "/privacy/": brandkit_pages_nav_privacy,
  "/terms/": brandkit_pages_nav_terms,
};

export function isSiteLocale(value: string | null | undefined): value is SiteLocale {
  return value !== null && value !== undefined && (locales as readonly string[]).includes(value);
}

function readStoredLocale(): SiteLocale | undefined {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return isSiteLocale(saved) ? saved : undefined;
  } catch {
    return undefined;
  }
}

function saveLocale(locale: SiteLocale): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    void locale;
  }
}

function consumeQueryLocale(): SiteLocale | undefined {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("lang")) return undefined;
  const query = url.searchParams.get("lang");
  url.searchParams.delete("lang");
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  if (!isSiteLocale(query)) return undefined;
  saveLocale(query);
  return query;
}

function replaceLastTextNode(element: Element, text: string): void {
  const nodes = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
  const target = nodes.at(-1);
  if (target) target.textContent = text;
}

function applyLinkLabels(selector: string, labels: Readonly<Record<string, MessageFn>>, locale: SiteLocale): void {
  for (const link of document.querySelectorAll<HTMLAnchorElement>(selector)) {
    const href = link.getAttribute("href");
    const msg = href ? labels[href] : undefined;
    if (msg) link.textContent = msg({}, { locale });
  }
}

function updateSwitcher(switcher: HTMLElement, locale: SiteLocale): void {
  const label = brandkit_common_language({}, { locale });
  switcher.dataset.locale = locale;
  const triggerLabel = switcher.querySelector<HTMLElement>('[data-slot="locale-switcher-trigger"] span[lang]');
  if (triggerLabel) {
    triggerLabel.setAttribute("lang", locale);
    triggerLabel.textContent = endonym(locale);
  }
  const triggerSr = switcher.querySelector<HTMLElement>('[data-slot="locale-switcher-trigger"] .sr-only');
  if (triggerSr) triggerSr.textContent = label;
  const list = switcher.querySelector<HTMLElement>('[data-slot="locale-switcher-list"]');
  if (list) list.setAttribute("aria-label", label);
  for (const item of switcher.querySelectorAll<HTMLAnchorElement>('[data-slot="locale-switcher-item"]')) {
    const active = item.lang === locale;
    if (active) item.setAttribute("aria-current", "true");
    else item.removeAttribute("aria-current");
    const icon = item.querySelector<SVGElement>("svg");
    if (icon) icon.style.visibility = active ? "visible" : "hidden";
  }
}

function updateHeader(locale: SiteLocale): void {
  const skip = document.querySelector<HTMLElement>('[data-slot="skip-link"] span');
  if (skip) skip.textContent = brandkit_kit_nav_skip({}, { locale });

  const menuLabel = brandkit_common_menu({}, { locale });
  const phoneSummary = document.querySelector<HTMLElement>("[data-nav-bar-phone] summary");
  if (phoneSummary) phoneSummary.setAttribute("aria-label", menuLabel);
  const phoneNav = document.querySelector<HTMLElement>('[data-slot="nav-bar-phone"] nav');
  if (phoneNav) phoneNav.setAttribute("aria-label", menuLabel);

  applyLinkLabels('[data-slot="nav-bar"] [data-slot="navigation-menu-link"]', NAV_LABELS, locale);
  applyLinkLabels('[data-slot="nav-bar-phone"] a[data-nav-bar-link]', NAV_LABELS, locale);

  const ctaLabel = site_cta_build({}, { locale });
  for (const cta of document.querySelectorAll<HTMLAnchorElement>(
    '[data-slot="nav-bar"] a[data-slot="button"][href="/recipe/"]',
  )) {
    cta.textContent = ctaLabel;
  }

  const githubLabel = brandkit_kit_nav_github({}, { locale });
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-slot="nav-bar"] a[href*="github.com"]')) {
    replaceLastTextNode(link, githubLabel);
  }

  const toggle = document.querySelector<HTMLButtonElement>('[data-slot="theme-toggle"]');
  if (toggle) toggle.setAttribute("aria-label", brandkit_kit_theme_toggle({}, { locale }));
}

function updateClosing(locale: SiteLocale): void {
  const title = document.getElementById("closing-title");
  if (title) title.textContent = site_closing_title({}, { locale });
  applyLinkLabels('section[aria-labelledby="closing-title"] a', CLOSING_LABELS, locale);
}

function updateFooter(locale: SiteLocale): void {
  const headings = document.querySelectorAll<HTMLElement>('[data-slot="footer-columns"] h2');
  for (const [index, heading] of [...headings].entries()) {
    const msg = FOOTER_COLUMN_LABELS[index];
    if (msg) heading.textContent = msg({}, { locale });
  }

  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-slot="footer-columns"] a')) {
    const href = link.getAttribute("href");
    const msg = href ? FOOTER_LINK_LABELS[href] : undefined;
    if (!msg) continue;
    const label = link.querySelector<HTMLElement>("span") ?? link;
    label.textContent = msg({}, { locale });
  }

  const familyHeading = document.querySelector<HTMLElement>('[data-slot="footer-family"] h2');
  if (familyHeading) familyHeading.textContent = brandkit_kit_footer_family({}, { locale });

  const releaseLabel = brandkit_kit_changelog_latest_release({}, { locale });
  const statusTag = document.querySelector<HTMLElement>('[data-slot="site-footer"] [data-slot="tag"]');
  if (statusTag) {
    const version = /v?\d+\.\d+\.\d+(?:-[\w.]+)?/.exec(statusTag.textContent ?? "")?.[0];
    if (version) replaceLastTextNode(statusTag, `${releaseLabel} ${version}`);
  }
}

function markEnglishContent(): void {
  const content = document.querySelector<HTMLElement>("main");
  if (!content) return;
  content.lang = baseLocale;
  content.dir = textDirection(baseLocale);
}

export function applySiteLocale(locale: SiteLocale): void {
  document.documentElement.lang = locale;
  document.documentElement.dir = textDirection(locale);
  markEnglishContent();
  for (const switcher of document.querySelectorAll<HTMLElement>("[data-site-locale-switcher]")) {
    updateSwitcher(switcher, locale);
  }
  updateHeader(locale);
  updateClosing(locale);
  updateFooter(locale);
}

function ensureCheckIcons(switcher: HTMLElement): void {
  const template = switcher.querySelector<SVGElement>('[data-slot="locale-switcher-item"] svg');
  if (!template) return;
  for (const item of switcher.querySelectorAll<HTMLAnchorElement>('[data-slot="locale-switcher-item"]')) {
    if (!item.querySelector("svg")) {
      const clone = template.cloneNode(true) as SVGElement;
      clone.style.visibility = "hidden";
      item.append(clone);
    }
  }
}

export function installSiteLocaleSwitcher(): void {
  const switchers = document.querySelectorAll<HTMLElement>("[data-site-locale-switcher]");
  if (switchers.length === 0) return;
  for (const switcher of switchers) ensureCheckIcons(switcher);
  const initial = consumeQueryLocale() ?? readStoredLocale() ?? baseLocale;
  applySiteLocale(initial);
  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const item = target?.closest<HTMLAnchorElement>('[data-site-locale-switcher] [data-slot="locale-switcher-item"]');
    if (!item || !isSiteLocale(item.lang)) return;
    event.preventDefault();
    saveLocale(item.lang);
    applySiteLocale(item.lang);
    const details = item.closest<HTMLDetailsElement>("details");
    if (details) details.open = false;
  });
}
