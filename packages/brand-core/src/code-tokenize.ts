export type { CodeLanguage, Token } from "./data.ts";
import type { CodeLanguage, Token } from "./data.ts";
import { createHighlighterCoreSync, type HighlighterCore, type LanguageRegistration } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import astro from "shiki/langs/astro.mjs";
import bash from "shiki/langs/bash.mjs";
import css from "shiki/langs/css.mjs";
import html from "shiki/langs/html.mjs";
import json from "shiki/langs/json.mjs";
import python from "shiki/langs/python.mjs";
import rust from "shiki/langs/rust.mjs";
import svelte from "shiki/langs/svelte.mjs";
import toml from "shiki/langs/toml.mjs";
import typescript from "shiki/langs/typescript.mjs";
import yaml from "shiki/langs/yaml.mjs";
import { brandCode } from "./code-theme.ts";

const grammars: Record<Exclude<CodeLanguage, "text">, LanguageRegistration[]> = {
  astro,
  bash,
  css,
  html,
  json,
  python,
  rust,
  svelte,
  toml,
  typescript,
  yaml,
};

let highlighter: HighlighterCore | undefined;
const loaded = new Set<string>();

function ensureHighlighter(lang: Exclude<CodeLanguage, "text">): HighlighterCore {
  highlighter ??= createHighlighterCoreSync({
    themes: [brandCode],
    langs: [],
    engine: createJavaScriptRegexEngine(),
  });
  if (!loaded.has(lang)) {
    highlighter.loadLanguageSync(grammars[lang]);
    loaded.add(lang);
  }
  return highlighter;
}

export function tokenize(code: string, lang: CodeLanguage): Token[][] {
  if (lang === "text") return code.split("\n").map((line) => [{ content: line }]);
  const tokenizeTimeLimit = typeof window === "undefined" ? 5000 : undefined;
  return ensureHighlighter(lang).codeToTokens(code, { lang, theme: "brand", tokenizeTimeLimit }).tokens;
}

export function loadCodeLanguage(_lang: CodeLanguage): Promise<boolean> {
  return Promise.resolve(false);
}

export type CodeFile = { label: string; code: string; lang?: CodeLanguage };
