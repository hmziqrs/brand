import type { WebpackConfiguration } from "@remotion/bundler"

const theme = /brand-core[/\\]theme\.css$/

export const webpackOverride = (config: WebpackConfiguration) => {
  const rules = config.module?.rules ?? []
  for (const rule of rules as Array<{ test?: unknown; use?: unknown; exclude?: unknown }>) {
    if (rule?.test && String(rule.test).includes("css") && rule.use) rule.exclude = theme
  }
  rules.push({ test: theme, type: "asset/source" })
  if (config.module) config.module.rules = rules
  return config
}
