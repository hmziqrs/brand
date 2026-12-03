import { createCssVariablesTheme } from "shiki/core"

/*
 * Shiki theme pointing code colors at theme.css's --code-* tokens, so highlighting follows
 * light/dark mode and the brand color. Name it "brand" when highlighting: `themes: [brandCode]`
 * or `markdown.shikiConfig.theme`.
 */
export const brandCode = createCssVariablesTheme({ name: "brand", variablePrefix: "--code-" })

// neutral-ignore-start: deprecated alias under the old theme name
/**
 * @deprecated Use `brandCode` (theme name "brand"). Kept, under its old theme name, for one
 * release so `theme: "hmziq"` keeps working.
 */
export const hmziqCode = createCssVariablesTheme({ name: "hmziq", variablePrefix: "--code-" })
// neutral-ignore-end
