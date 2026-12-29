import type { DocsPage } from "@hmziqrs/brand-roster/docs";
import arGuides from "#src/data/docs-i18n/ar/guides.json";
import arPages1 from "#src/data/docs-i18n/ar/pages-1.json";
import arPages2 from "#src/data/docs-i18n/ar/pages-2.json";
import arPages3 from "#src/data/docs-i18n/ar/pages-3.json";
import arPages4 from "#src/data/docs-i18n/ar/pages-4.json";
import zhGuides from "#src/data/docs-i18n/zh/guides.json";
import zhPages1 from "#src/data/docs-i18n/zh/pages-1.json";
import zhPages2 from "#src/data/docs-i18n/zh/pages-2.json";
import zhPages3 from "#src/data/docs-i18n/zh/pages-3.json";
import zhPages4 from "#src/data/docs-i18n/zh/pages-4.json";

export interface PageTranslation {
  title: string;
  visual: string;
  sections: Record<string, { title: string; text: string }>;
  recipes?: { need: string; compose: string }[];
  invariants?: string[];
  doNot?: string[];
}

export interface GuidePack {
  groups: Record<string, string>;
  meta: Record<string, { title: string; visual: string }>;
  index: {
    sections: Record<string, string>;
    intro: string;
    bullets: string[];
    brandGuideTopics: { title: string; text: string; linkText: string | null }[];
    agentBullets: string[];
  };
  install: { afterBuild: string; toolchainHeading: string; toolchainBullets: string[] };
  setup: { steps: Record<string, { text: string; where: string }> };
  config: {
    sections: Record<string, string>;
    intro: string;
    columns: { field: string; type: string; description: string };
    topLevelFields: Record<string, string>;
    scopeFields: Record<string, string>;
  };
  packages: {
    sections: Record<string, string>;
    intro: string;
    columns: { pkg: string; role: string; exports: string };
    roles: Record<string, string>;
    installBullets: string[];
  };
  socialImages: {
    sections: Record<string, string>;
    intro: string;
    draw: string;
    options: string[];
    covers: string[];
  };
  upgrade: {
    sections: Record<string, string>;
    movingBullets: string[];
    adoptingBullets: string[];
    toolchainBullets: string[];
    shaderIntro: string;
    shaderPlugin: string;
    directImports: string;
  };
  agents: {
    sections: Record<string, string>;
    llmsTxt: string;
    llmsFullTxt: string;
    registryJson: string;
    commandLine: string;
    skillsIntro: string;
    skillBullets: string[];
    columns: { check: string; stops: string; where: string };
    checks: Record<string, { stops: string; where: string }>;
    toolsLine: string;
  };
}

const GUIDE_PACKS: Record<string, GuidePack> = {
  ar: arGuides,
  zh: zhGuides,
};

const PAGE_PACKS: Record<string, Record<string, PageTranslation>> = {
  ar: { ...arPages1, ...arPages2, ...arPages3, ...arPages4 },
  zh: { ...zhPages1, ...zhPages2, ...zhPages3, ...zhPages4 },
};

export function docsGuidePack(locale: string): GuidePack | undefined {
  return GUIDE_PACKS[locale];
}

export function docsGroupTitle(title: string, locale: string): string {
  return GUIDE_PACKS[locale]?.groups[title] ?? title;
}

export function docsPageTitle(slug: string, fallback: string, locale: string): string {
  return GUIDE_PACKS[locale]?.meta[slug]?.title ?? PAGE_PACKS[locale]?.[slug]?.title ?? fallback;
}

export function localizeDocsPage(page: DocsPage, locale: string): DocsPage {
  if (locale === "en") return page;
  const meta = GUIDE_PACKS[locale]?.meta[page.slug];
  if (meta) return { ...page, title: meta.title, visual: meta.visual };
  const entry = PAGE_PACKS[locale]?.[page.slug];
  if (!entry) return page;
  return {
    ...page,
    title: entry.title,
    visual: entry.visual,
    sections: page.sections.map((section) => {
      const translated = entry.sections[section.id];
      return translated ? { ...section, title: translated.title, text: translated.text } : section;
    }),
    recipes: entry.recipes ? page.recipes.map((recipe, i) => entry.recipes?.[i] ?? recipe) : page.recipes,
    invariants: entry.invariants ?? page.invariants,
    doNot: entry.doNot ?? page.doNot,
  };
}
