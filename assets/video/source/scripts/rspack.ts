import type { RspackConfiguration } from "@remotion/bundler"

const theme = /brand-core[/\\]theme\.css$/

export const rspackOverride = (config: RspackConfiguration) => {
  const module = (config.module ??= {})
  const rules = (module.rules ??= [])
  for (const rule of rules as Array<{ test?: unknown; use?: unknown; exclude?: unknown }>) {
    if (rule?.test && String(rule.test).includes("css") && rule.use) rule.exclude = theme
  }
  rules.push({ test: theme, type: "asset/source" })
  return config
}
