// Markdown on the brand: core's four rehype plugins on Astro's unified() processor,
// and Astro's own highlighter off (core's codeMeta highlights with the brand theme).
import { isUnifiedProcessor, unified } from "@astrojs/markdown-remark";

/** @returns {Promise<any[]>} */
export async function corePlugins() {
  const [{ headingAnchor }, { callout }, { codeMeta }, { table }] = await Promise.all([
    import("@hmziq/brand-core/markdown/heading-anchor"),
    import("@hmziq/brand-core/markdown/callout"),
    import("@hmziq/brand-core/markdown/code-meta"),
    import("@hmziq/brand-core/markdown/table"),
  ]);
  return [headingAnchor, callout, codeMeta, table];
}

/**
 * The plugin function of one rehype list entry (`fn` or `[fn, options]`).
 * @param {unknown} entry
 */
const pluginOf = (entry) => (Array.isArray(entry) ? entry[0] : entry);

/**
 * Puts core's plugins in front of an existing unified processor's rehype list (once:
 * plugins already there, by identity or name, are not added again), or sets
 * `unified({ rehypePlugins })` when the site has another processor. Returns the
 * markdown config to merge, or null when the processor was changed in place.
 * @param {import("astro").AstroConfig} config
 * @param {import("astro").AstroIntegrationLogger} logger
 * @returns {Promise<Record<string, unknown>>}
 */
export async function brandMarkdown(config, logger) {
  const plugins = await corePlugins();
  const processor = /** @type {any} */ (config.markdown.processor);
  if (processor && isUnifiedProcessor(processor)) {
    const list = processor.options.rehypePlugins;
    const names = new Set(list.map(pluginOf).map((/** @type {any} */ p) => (typeof p === "function" ? p.name : p)));
    const missing = plugins.filter((p) => !list.some((/** @type {unknown} */ e) => pluginOf(e) === p) && !names.has(p.name));
    // The processor reads options at render time, so prepending in place is enough.
    list.unshift(...missing);
    return { syntaxHighlight: false };
  }
  if (processor && processor.name !== "satteri") {
    logger.warn(`markdown.processor is "${processor.name}", so the brand's Markdown plugins are not added. Use unified() from @astrojs/markdown-remark, or pass markdown: false to brand().`);
    return { syntaxHighlight: false };
  }
  // Astro's default processor (satteri) takes no rehype plugins: switch to unified().
  return { syntaxHighlight: false, processor: unified({ rehypePlugins: plugins }) };
}
