// theme.css must load as text: the color resolver reads real tokens in the browser. Remotion's own .css rule would route it
// through style-loader, so that rule steps aside for this file. Shared by remotion.config.ts and the render scripts.
import type { WebpackConfiguration } from "@remotion/bundler"

const theme = /brand-core[/\\]theme\.css$/

export const webpackOverride = (config: WebpackConfiguration) => {
  for (const rule of config.module.rules as Array<{ test?: unknown; use?: unknown; exclude?: unknown }>) {
    if (rule?.test && String(rule.test).includes("css") && rule.use) rule.exclude = theme
  }
  config.module.rules.push({ test: theme, type: "asset/source" })
  return config
}
