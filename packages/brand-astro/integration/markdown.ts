import { isUnifiedProcessor, unified, type RehypePlugins } from "@astrojs/markdown-remark";
import { callout } from "@hmziqrs/brand-core/markdown/callout";
import { codeMeta } from "@hmziqrs/brand-core/markdown/code-meta";
import { fileTree } from "@hmziqrs/brand-core/markdown/file-tree";
import { flow } from "@hmziqrs/brand-core/markdown/flow";
import { headingAnchor } from "@hmziqrs/brand-core/markdown/heading-anchor";
import { table } from "@hmziqrs/brand-core/markdown/table";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { coreRoot } from "./paths.ts";
import type { AstroConfig, AstroIntegrationLogger } from "astro";
import type { ProjectLocales } from "./i18n.ts";
import type { ConfigUpdate } from "./types.ts";

export const corePlugins = (project?: ProjectLocales): RehypePlugins => [
  headingAnchor,
  callout,
  fileTree,
  flow,
  table,
  [codeMeta, { locales: project?.locales ?? [], baseLocale: project?.baseLocale }],
];

export function kitVersion(): string {
  const { version } = JSON.parse(readFileSync(join(coreRoot, "package.json"), "utf8")) as { version: string };
  const localBuild = join(coreRoot, "dist/.source-hash");
  return existsSync(localBuild) ? `${version}+${readFileSync(localBuild, "utf8").trim()}` : version;
}

function brandCacheKey(_options: { kit: string }): void {}

const pluginOf = (entry: RehypePlugins[number]) => (Array.isArray(entry) ? entry[0] : entry);

const nameOf = (entry: RehypePlugins[number]) => {
  const plugin = pluginOf(entry);
  return typeof plugin === "function" ? plugin.name : plugin;
};

export function brandMarkdown(
  config: AstroConfig,
  logger: AstroIntegrationLogger,
  project?: ProjectLocales,
): NonNullable<ConfigUpdate["markdown"]> {
  // why: Astro reuses rendered Markdown until the serialized config changes, and functions do not serialize
  const plugins: RehypePlugins = [...corePlugins(project), [brandCacheKey, { kit: kitVersion() }]];
  const processor = config.markdown.processor;
  if (processor && isUnifiedProcessor(processor)) {
    const list = processor.options.rehypePlugins;
    const names = new Set(list.map(nameOf));
    const missing = plugins.filter((p) => !list.some((e) => pluginOf(e) === pluginOf(p)) && !names.has(nameOf(p)));
    list.unshift(...missing);
    return { syntaxHighlight: false };
  }
  if (processor && processor.name !== "satteri") {
    logger.warn(
      `markdown.processor is "${processor.name}", so the brand's Markdown plugins are not added. Use unified() from @astrojs/markdown-remark, or pass markdown: false to brand().`,
    );
    return { syntaxHighlight: false };
  }
  return { syntaxHighlight: false, processor: unified({ rehypePlugins: plugins }) };
}
