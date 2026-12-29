import { foldForSearch } from "./i18n/format.ts";
import { slug } from "./scroll-spy.ts";
import { blockWords, type RichBlock } from "./rich-blocks.ts";

export type FaqEntry = { id: string; topic: string; q: string; blocks: RichBlock[] };

export type FaqPageIntro = {
  reviewed: string;
  title: [string, string];
  lede?: string;
  close: {
    title: string;
    line?: string;
    primary?: { label: string; href: string };
    secondary?: { label: string; href: string };
  };
};

export type FaqPageData = { intro: FaqPageIntro; entries: FaqEntry[] };

export type FaqTopic = { topic: string; id: string; items: FaqEntry[] };

const wordsCache = new WeakMap<FaqEntry, string>();

export const faqWords = (e: FaqEntry): string => {
  let words = wordsCache.get(e);
  if (words === undefined) {
    words = foldForSearch(`${e.q} ${e.topic} ${blockWords(e.blocks)}`);
    wordsCache.set(e, words);
  }
  return words;
};

export const faqNeedle = (query: string): string => foldForSearch(query);

export function faqMatches(entries: readonly FaqEntry[], query: string): FaqEntry[] {
  const needle = foldForSearch(query);
  if (needle === "") return [...entries];
  return entries.filter((e) => faqWords(e).includes(needle));
}

export function faqTopics(entries: readonly FaqEntry[]): FaqTopic[] {
  const grouped = new Map<string, FaqEntry[]>();
  for (const entry of entries) {
    let list = grouped.get(entry.topic);
    if (!list) {
      list = [];
      grouped.set(entry.topic, list);
    }
    list.push(entry);
  }
  const out: FaqTopic[] = [];
  for (const [topic, items] of grouped) out.push({ topic, id: `faq-${slug(topic)}`, items });
  return out;
}

export const faqNumber = (entries: readonly FaqEntry[], id: string): number =>
  entries.findIndex((e) => e.id === id) + 1;

export interface FaqCountWords {
  showing: (shown: number, total: number) => string;
  total: (questions: number, topics: number) => string;
}

const ENGLISH_COUNT: FaqCountWords = {
  showing: (shown, total) => `${shown} of ${total} questions`,
  total: (questions, topics) => `${questions} questions · ${topics} topics`,
};

export function faqCount(
  entries: readonly FaqEntry[],
  shown: number,
  query: string,
  words: FaqCountWords = ENGLISH_COUNT,
): string {
  return faqNeedle(query)
    ? words.showing(shown, entries.length)
    : words.total(entries.length, new Set(entries.map((e) => e.topic)).size);
}
