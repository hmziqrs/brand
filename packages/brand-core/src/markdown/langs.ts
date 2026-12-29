import type { LanguageInput } from "shiki/core";
import { canonicalLang, isBrandLang, langAliases, type BrandLang, type LangAlias } from "./lang-loaders.ts";
export { canonicalLang, isBrandLang, langAliases, type BrandLang, type LangAlias };
import astro from "shiki/langs/astro.mjs";
import bash from "shiki/langs/bash.mjs";
import batch from "shiki/langs/batch.mjs";
import c from "shiki/langs/c.mjs";
import cpp from "shiki/langs/cpp.mjs";
import csharp from "shiki/langs/csharp.mjs";
import css from "shiki/langs/css.mjs";
import diff from "shiki/langs/diff.mjs";
import dockerfile from "shiki/langs/dockerfile.mjs";
import go from "shiki/langs/go.mjs";
import graphql from "shiki/langs/graphql.mjs";
import html from "shiki/langs/html.mjs";
import ini from "shiki/langs/ini.mjs";
import java from "shiki/langs/java.mjs";
import javascript from "shiki/langs/javascript.mjs";
import json from "shiki/langs/json.mjs";
import jsonc from "shiki/langs/jsonc.mjs";
import jsx from "shiki/langs/jsx.mjs";
import markdown from "shiki/langs/markdown.mjs";
import php from "shiki/langs/php.mjs";
import powershell from "shiki/langs/powershell.mjs";
import python from "shiki/langs/python.mjs";
import regex from "shiki/langs/regex.mjs";
import ruby from "shiki/langs/ruby.mjs";
import rust from "shiki/langs/rust.mjs";
import sql from "shiki/langs/sql.mjs";
import svelte from "shiki/langs/svelte.mjs";
import toml from "shiki/langs/toml.mjs";
import tsx from "shiki/langs/tsx.mjs";
import typescript from "shiki/langs/typescript.mjs";
import vue from "shiki/langs/vue.mjs";
import xml from "shiki/langs/xml.mjs";
import yaml from "shiki/langs/yaml.mjs";

export const brandLangGrammars = {
  bash,
  powershell,
  batch,
  css,
  html,
  xml,
  json,
  jsonc,
  javascript,
  typescript,
  tsx,
  jsx,
  python,
  rust,
  go,
  java,
  c,
  cpp,
  csharp,
  ruby,
  php,
  sql,
  yaml,
  toml,
  markdown,
  diff,
  astro,
  svelte,
  vue,
  graphql,
  dockerfile,
  ini,
  regex,
} as const;

export const brandLangNames: BrandLang[] = Object.keys(brandLangGrammars) as BrandLang[];

export const brandLangs: LanguageInput[] = brandLangNames.map((name) => brandLangGrammars[name]);
