import {
  createHighlighterCoreSync,
  type HighlighterCore,
  type LanguageInput,
  type LanguageRegistration,
} from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { brandCode } from "./code-theme.ts";
import type { Token } from "./data.ts";

const MAX_CACHE_ENTRIES = 512;
const MAX_CACHE_CHARS = 2_000_000;

let sharedHighlighter: HighlighterCore | undefined;
const loadedLangs = new Set<string>();
const pendingLangs = new Map<string, Promise<void>>();
const pendingCustomLangs = new WeakMap<LanguageInput, Promise<void>>();

const tokenCache = new Map<string, { tokens: Token[][]; chars: number }>();
let cachedChars = 0;

export function sharedShikiHighlighter(): HighlighterCore {
  sharedHighlighter ??= createHighlighterCoreSync({
    themes: [brandCode],
    langs: [],
    engine: createJavaScriptRegexEngine(),
  });
  return sharedHighlighter;
}

export function loadShikiLangSync(lang: string, registration: LanguageRegistration[]): HighlighterCore {
  const highlighter = sharedShikiHighlighter();
  if (!loadedLangs.has(lang)) {
    if (!highlighter.getLoadedLanguages().includes(lang)) {
      highlighter.loadLanguageSync(registration);
    }
    loadedLangs.add(lang);
  }
  return highlighter;
}

export function loadShikiLangAsync(lang: string, input: LanguageInput): Promise<void> {
  const highlighter = sharedShikiHighlighter();
  if (loadedLangs.has(lang) || highlighter.getLoadedLanguages().includes(lang)) {
    loadedLangs.add(lang);
    return Promise.resolve();
  }
  const existing = pendingLangs.get(lang);
  if (existing) return existing;
  const task = highlighter
    .loadLanguage(input)
    .then(() => {
      loadedLangs.add(lang);
    })
    .finally(() => {
      pendingLangs.delete(lang);
    });
  pendingLangs.set(lang, task);
  return task;
}

export function loadCustomShikiLangs(langs: readonly LanguageInput[]): Promise<void[]> {
  const highlighter = sharedShikiHighlighter();
  return Promise.all(
    langs.map((input) => {
      const existing = pendingCustomLangs.get(input);
      if (existing) return existing;
      const task = highlighter.loadLanguage(input).catch((error: unknown) => {
        pendingCustomLangs.delete(input);
        throw error;
      });
      pendingCustomLangs.set(input, task);
      return task;
    }),
  );
}

function getCachedTokens(key: string): Token[][] | undefined {
  const entry = tokenCache.get(key);
  if (!entry) return undefined;
  tokenCache.delete(key);
  tokenCache.set(key, entry);
  return entry.tokens;
}

function setCachedTokens(key: string, tokens: Token[][], chars: number): void {
  if (chars > MAX_CACHE_CHARS / 4) return;
  const previous = tokenCache.get(key);
  if (previous) {
    cachedChars -= previous.chars;
    tokenCache.delete(key);
  }
  while (tokenCache.size >= MAX_CACHE_ENTRIES || cachedChars + chars > MAX_CACHE_CHARS) {
    const oldest = tokenCache.keys().next();
    if (oldest.done) break;
    const evicted = tokenCache.get(oldest.value);
    if (evicted) cachedChars -= evicted.chars;
    tokenCache.delete(oldest.value);
  }
  tokenCache.set(key, { tokens, chars });
  cachedChars += chars;
}

export function tokenizeCached(highlighter: HighlighterCore, code: string, lang: string): Token[][] {
  const key = `${lang}\0${code}`;
  const hit = getCachedTokens(key);
  if (hit) return hit;
  const tokenizeTimeLimit = typeof window === "undefined" ? 5000 : undefined;
  const tokens = highlighter.codeToTokens(code, { lang, theme: "brand", tokenizeTimeLimit }).tokens;
  setCachedTokens(key, tokens, code.length);
  return tokens;
}
