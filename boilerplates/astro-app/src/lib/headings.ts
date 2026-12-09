import { slug } from "@hmziqrs/brand-core/scroll-spy";
import type { TocItem } from "#brand/components/toc.astro";

const heading = /^#{2,3}\s+(.+?)\s*$/;

const plain = (text: string) =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .trim();

export function headingsOf(body: string): TocItem[] {
  const items: TocItem[] = [];
  const lines = body.split("\n");
  let fenced = false;
  for (const line of lines) {
    if (line.startsWith("```")) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const match = heading.exec(line);
    if (!match) continue;
    const label = plain(match[1]);
    const id = slug(label);
    if (id) items.push({ id, label });
  }
  return items;
}
