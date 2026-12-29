import type { LanguageRegistration } from "shiki/core";

export type GrammarLoader = () => Promise<{ default: LanguageRegistration[] } | LanguageRegistration[]>;

export const brandLangLoaders = {
  bash: () => import("shiki/langs/bash.mjs"),
  powershell: () => import("shiki/langs/powershell.mjs"),
  batch: () => import("shiki/langs/batch.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  xml: () => import("shiki/langs/xml.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  jsonc: () => import("shiki/langs/jsonc.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  jsx: () => import("shiki/langs/jsx.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  rust: () => import("shiki/langs/rust.mjs"),
  go: () => import("shiki/langs/go.mjs"),
  java: () => import("shiki/langs/java.mjs"),
  c: () => import("shiki/langs/c.mjs"),
  cpp: () => import("shiki/langs/cpp.mjs"),
  csharp: () => import("shiki/langs/csharp.mjs"),
  ruby: () => import("shiki/langs/ruby.mjs"),
  php: () => import("shiki/langs/php.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
  toml: () => import("shiki/langs/toml.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
  diff: () => import("shiki/langs/diff.mjs"),
  astro: () => import("shiki/langs/astro.mjs"),
  svelte: () => import("shiki/langs/svelte.mjs"),
  vue: () => import("shiki/langs/vue.mjs"),
  graphql: () => import("shiki/langs/graphql.mjs"),
  dockerfile: () => import("shiki/langs/dockerfile.mjs"),
  ini: () => import("shiki/langs/ini.mjs"),
  regex: () => import("shiki/langs/regex.mjs"),
} as const satisfies Record<string, GrammarLoader>;

export type BrandLang = keyof typeof brandLangLoaders;

export const langAliases = {
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  yml: "yaml",
  md: "markdown",
  ts: "typescript",
  js: "javascript",
  py: "python",
  rs: "rust",
  bat: "batch",
  cmd: "batch",
  ps1: "powershell",
  txt: "plaintext",
  text: "plaintext",
  "": "plaintext",
} as const;

export type LangAlias = keyof typeof langAliases;

export function canonicalLang(lang?: string | null): string {
  const name = (lang ?? "").trim().toLowerCase();
  if (Object.hasOwn(langAliases, name)) return langAliases[name as LangAlias];
  return name;
}

export function isBrandLang(lang?: string | null): boolean {
  const canonical = canonicalLang(lang);
  return canonical !== "plaintext" && Object.hasOwn(brandLangLoaders, canonical);
}

export function unwrapGrammar(
  mod: { default: LanguageRegistration[] } | LanguageRegistration[],
): LanguageRegistration[] {
  return typeof mod === "object" && mod !== null && "default" in mod ? mod.default : mod;
}
