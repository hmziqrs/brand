import { readBuild, type BuildFiles } from "../build-files.ts";
import type { FamilyIcon, Finding, HtmlRule, Rule } from "../types.ts";
import { flatMark, lookRules, repeatingRules } from "./look.ts";
import { materialUse } from "./material.ts";
import { mergeRepeats, pathOf, type Page } from "./page.ts";
import { emptySearch, linkSlash, missingAsset, siteOf } from "./site-assets.ts";
import { siteChrome } from "./site-chrome.ts";
import { sharedOg, uniqueTitle } from "./site-meta.ts";

type SiteRun = {
  rules: readonly HtmlRule[];
  exempt: (file: string, rule: Rule) => boolean;
  siteMaterial?: string | null | undefined;
  family?: readonly FamilyIcon[] | undefined;
  build?: BuildFiles | undefined;
};

const depth = (page: Page): number => page.path.split("/").filter((segment) => segment !== "").length;

export function checkSite(dir: string, pages: readonly Page[], run: SiteRun): Finding[] {
  const sorted = [...pages].sort((a, b) => depth(a) - depth(b) || a.path.localeCompare(b.path));
  const site = siteOf(sorted, run.build ?? readBuild(dir));
  const siteRules: Partial<Record<HtmlRule, () => Finding[]>> = {
    "site-chrome": () => siteChrome(sorted),
    "flat-mark": () => sorted.flatMap((page) => flatMark(page, run.family)),
    "material-use": () => sorted.flatMap((page) => materialUse(page, run.siteMaterial)),
    "unique-title": () => uniqueTitle(sorted, site.basePath),
    "shared-og": () => sharedOg(sorted, site.basePath),
    "missing-asset": () => missingAsset(sorted, site),
    "empty-search": () => emptySearch(sorted, site),
    "link-slash": () => linkSlash(sorted, site),
  };
  return run.rules.flatMap((rule) => {
    const look = lookRules[rule];
    const all = look === undefined ? (siteRules[rule]?.() ?? []) : sorted.flatMap(look);
    const found = all.filter((finding) => !run.exempt(finding.file, rule));
    return repeatingRules.has(rule) ? mergeRepeats(found, (file) => pathOf(dir, file)) : found;
  });
}
