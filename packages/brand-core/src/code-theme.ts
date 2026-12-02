import { createCssVariablesTheme } from "shiki/core"

/*
 * Shiki theme pointing code colors at theme.css's --code-* tokens, so highlighting follows
 * light/dark mode and the brand color. Name it "hmziq" when highlighting: `themes: [hmziqCode]`
 * or `markdown.shikiConfig.theme`.
 */
export const hmziqCode = createCssVariablesTheme({ name: "hmziq", variablePrefix: "--code-" })
