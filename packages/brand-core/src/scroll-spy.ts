import type { TocItem } from "./vocabulary.ts";

export function scrollSpy(ids: string[], onChange: (id: string) => void): () => void {
  const heads = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
  let frame = 0;
  const update = () => {
    frame = 0;
    const line = window.innerHeight * 0.3;
    let id = heads[0]?.id;
    for (const h of heads) if (h.getBoundingClientRect().top <= line) id = h.id;
    if (id) onChange(id);
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
    cancelAnimationFrame(frame);
  };
}

export const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export type HeadingInfo = { depth: number; slug: string; text: string };

export function tocFrom(headings: readonly HeadingInfo[], depths: readonly number[] = [2, 3]): TocItem[] {
  if (!depths.length) return [];
  const top = Math.min(...depths);
  return headings
    .filter((h) => depths.includes(h.depth) && h.slug)
    .map((h) => ({ id: h.slug, label: h.text, depth: h.depth === top ? 2 : 3 }));
}
