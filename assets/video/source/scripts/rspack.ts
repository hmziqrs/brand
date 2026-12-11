import type { RspackConfiguration } from "@remotion/bundler";

const theme = /brand-core[/\\](?:theme|palette|system)\.css$/;

const mentionsCss = (test: unknown): boolean =>
  typeof test === "string" || typeof test === "function" || test instanceof RegExp
    ? String(test).includes("css")
    : Array.isArray(test) && test.some(mentionsCss);

export const rspackOverride = (config: RspackConfiguration) => {
  const module = (config.module ??= {});
  const rules = (module.rules ??= []);
  for (const rule of rules as Array<{ test?: unknown; use?: unknown; exclude?: unknown }>) {
    if (rule?.test && mentionsCss(rule.test) && rule.use) rule.exclude = theme;
  }
  rules.push({ test: theme, type: "asset/source" });
  return config;
};
