import { slug } from "./scroll-spy.ts";
import { blockWords, type RichBlock } from "./rich-blocks.ts";

export type FaqEntry = { id: string; topic: string; q: string; blocks: RichBlock[] };

export type FaqPageIntro = {
  reviewed: string;
  title: [string, string];
  lede: string;
  close: {
    title: string;
    line: string;
    primary: { label: string; href: string };
    secondary: { label: string; href: string };
  };
};

export type FaqPageData = { intro: FaqPageIntro; entries: FaqEntry[] };

export type FaqTopic = { topic: string; id: string; items: FaqEntry[] };

export const faqWords = (e: FaqEntry): string => `${e.q} ${e.topic} ${blockWords(e.blocks)}`.toLowerCase();

export const faqNeedle = (query: string): string => query.trim().toLowerCase();

export function faqMatches(entries: readonly FaqEntry[], query: string): FaqEntry[] {
  const needle = faqNeedle(query);
  return entries.filter((e) => !needle || faqWords(e).includes(needle));
}

export function faqTopics(entries: readonly FaqEntry[]): FaqTopic[] {
  return [...new Set(entries.map((e) => e.topic))].map((topic) => ({
    topic,
    id: `faq-${slug(topic)}`,
    items: entries.filter((e) => e.topic === topic),
  }));
}

export const faqNumber = (entries: readonly FaqEntry[], id: string): number =>
  entries.findIndex((e) => e.id === id) + 1;

export function faqCount(entries: readonly FaqEntry[], shown: number, query: string): string {
  return faqNeedle(query)
    ? `${shown} of ${entries.length} questions`
    : `${entries.length} questions · ${new Set(entries.map((e) => e.topic)).size} topics`;
}
