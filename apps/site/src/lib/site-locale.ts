import { endonym, textDirection } from "@hmziqrs/brand-core/i18n/locale";
import { brandkit_common_language } from "$paraglide/messages/brandkit_common_language.js";
import { brandkit_common_menu } from "$paraglide/messages/brandkit_common_menu.js";
import { brandkit_kit_changelog_latest_release } from "$paraglide/messages/brandkit_kit_changelog_latest_release.js";
import { brandkit_kit_nav_github } from "$paraglide/messages/brandkit_kit_nav_github.js";
import { brandkit_kit_nav_skip } from "$paraglide/messages/brandkit_kit_nav_skip.js";
import { brandkit_kit_theme_toggle } from "$paraglide/messages/brandkit_kit_theme_toggle.js";
import { baseLocale, locales } from "$paraglide/runtime.js";

export type SiteLocale = (typeof locales)[number];

export const LOCALE_STORAGE_KEY = "hmziq-locale";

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

function replaceLastTextNode(element: Element, text: string): void {
  const nodes = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
  const target = nodes.at(-1);
  if (target) target.textContent = text;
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

function updateChrome(locale: SiteLocale): void {
  const skip = document.querySelector<HTMLElement>('[data-slot="skip-link"] span');
  if (skip) skip.textContent = brandkit_kit_nav_skip({}, { locale });

  const menuLabel = brandkit_common_menu({}, { locale });
  const phoneSummary = document.querySelector<HTMLElement>("[data-nav-bar-phone] summary");
  if (phoneSummary) phoneSummary.setAttribute("aria-label", menuLabel);
  const phoneNav = document.querySelector<HTMLElement>('[data-slot="nav-bar-phone"] nav');
  if (phoneNav) phoneNav.setAttribute("aria-label", menuLabel);

  const githubLabel = brandkit_kit_nav_github({}, { locale });
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-slot="nav-bar"] a[href*="github.com"]')) {
    replaceLastTextNode(link, githubLabel);
  }

  const toggle = document.querySelector<HTMLButtonElement>('[data-slot="theme-toggle"]');
  if (toggle) toggle.setAttribute("aria-label", brandkit_kit_theme_toggle({}, { locale }));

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
  updateChrome(locale);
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
  const query = new URLSearchParams(window.location.search).get("lang");
  const initial = isSiteLocale(query) ? query : (readStoredLocale() ?? baseLocale);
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
