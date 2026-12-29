export type { CodeLanguage, Token } from "./data.ts";
import type { CodeLanguage, Token } from "./data.ts";
import type { LanguageRegistration } from "shiki/core";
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
import { loadShikiLangSync, tokenizeCached } from "./shiki-shared.ts";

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

export function tokenize(code: string, lang: CodeLanguage): Token[][] {
  if (lang === "text") return code.split("\n").map((line) => [{ content: line }]);
  const highlighter = loadShikiLangSync(lang, grammars[lang]);
  return tokenizeCached(highlighter, code, lang);
}

export function loadCodeLanguage(_lang: CodeLanguage): Promise<boolean> {
  return Promise.resolve(false);
}

export type CodeFile = { label: string; code: string; lang?: CodeLanguage };
