import type { HighlighterCore, LanguageInput } from "shiki/core";
import type { CodeLanguage, Token } from "./data.ts";

export type { CodeLanguage, Token } from "./data.ts";
export type { CodeFile } from "./code-tokenize.ts";

type GrammarLoader = () => Promise<{ default: LanguageInput } | LanguageInput>;

const langLoaders: Record<Exclude<CodeLanguage, "text">, GrammarLoader> = {
  astro: () => import("shiki/langs/astro.mjs"),
  bash: () => import("shiki/langs/bash.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  rust: () => import("shiki/langs/rust.mjs"),
  svelte: () => import("shiki/langs/svelte.mjs"),
  toml: () => import("shiki/langs/toml.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
};

let highlighterPromise: Promise<HighlighterCore> | undefined;
let highlighterInstance: HighlighterCore | undefined;
const loadedLangs = new Set<string>();
const pendingLangs = new Map<string, Promise<boolean>>();
const browserTokenCache = new Map<string, Token[][]>();
const MAX_BROWSER_CACHE = 256;

async function initHighlighter(): Promise<HighlighterCore> {
  const [{ createHighlighterCore }, { createJavaScriptRegexEngine }, { brandCode }] = await Promise.all([
    import("shiki/core"),
    import("shiki/engine/javascript"),
    import("./code-theme.ts"),
  ]);
  const instance = await createHighlighterCore({
    themes: [brandCode],
    langs: [],
    engine: createJavaScriptRegexEngine(),
  });
  highlighterInstance = instance;
  return instance;
}

function ensureHighlighter(): Promise<HighlighterCore> {
  if (highlighterInstance) return Promise.resolve(highlighterInstance);
  if (highlighterPromise) return highlighterPromise;
  highlighterPromise = (async () => {
    try {
      return await initHighlighter();
    } catch (error) {
      highlighterPromise = undefined;
      throw error;
    }
  })();
  return highlighterPromise;
}

function unwrapGrammar(mod: { default: LanguageInput } | LanguageInput): LanguageInput {
  return typeof mod === "object" && mod !== null && "default" in mod ? mod.default : mod;
}

async function loadGrammar(lang: Exclude<CodeLanguage, "text">): Promise<boolean> {
  const [highlighter, grammarModule] = await Promise.all([ensureHighlighter(), langLoaders[lang]()]);
  await highlighter.loadLanguage(unwrapGrammar(grammarModule));
  loadedLangs.add(lang);
  return true;
}

export function tokenize(code: string, lang: CodeLanguage): Token[][] {
  if (lang === "text" || !highlighterInstance || !loadedLangs.has(lang)) {
    return code.split("\n").map((line) => [{ content: line }]);
  }
  const key = `${lang}\0${code}`;
  const cached = browserTokenCache.get(key);
  if (cached) return cached;
  const tokens = highlighterInstance.codeToTokens(code, { lang, theme: "brand" }).tokens;
  if (browserTokenCache.size >= MAX_BROWSER_CACHE) {
    const oldest = browserTokenCache.keys().next();
    if (!oldest.done) browserTokenCache.delete(oldest.value);
  }
  browserTokenCache.set(key, tokens);
  return tokens;
}

export function loadCodeLanguage(lang: CodeLanguage): Promise<boolean> {
  if (lang === "text" || loadedLangs.has(lang)) return Promise.resolve(false);
  const existing = pendingLangs.get(lang);
  if (existing) return existing;
  const task = loadGrammar(lang).finally(() => {
    pendingLangs.delete(lang);
  });
  pendingLangs.set(lang, task);
  return task;
}
