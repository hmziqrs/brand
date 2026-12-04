export type { Token } from "@hmziq/brand-core/data";
import type { Token } from "@hmziq/brand-core/data";
import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import bash from "shiki/langs/bash.mjs";
import css from "shiki/langs/css.mjs";
import html from "shiki/langs/html.mjs";
import json from "shiki/langs/json.mjs";
import python from "shiki/langs/python.mjs";
import rust from "shiki/langs/rust.mjs";
import svelte from "shiki/langs/svelte.mjs";
import toml from "shiki/langs/toml.mjs";
import typescript from "shiki/langs/typescript.mjs";
import { brandCode } from "@hmziq/brand-core/code-theme";

export type CodeLanguage = "bash" | "css" | "html" | "json" | "python" | "rust" | "svelte" | "toml" | "typescript" | "text";
const highlighter = createHighlighterCoreSync({
	themes: [brandCode],
	langs: [bash, css, html, json, python, rust, svelte, toml, typescript],
	engine: createJavaScriptRegexEngine(),
});

export function tokenize(code: string, lang: CodeLanguage): Token[][] {
	if (lang === "text") return code.split("\n").map((line) => [{ content: line }]);
	return highlighter.codeToTokens(code, { lang, theme: "brand" }).tokens;
}

export type CodeFile = { label: string; code: string; lang?: CodeLanguage };
