import { blankComments, classLists, type ClassList } from "../classes.ts";
import { lineAt } from "../files.ts";
import type { Finding } from "../types.ts";

export interface Signature {
  family: string;
  tokens: readonly string[];
  own: readonly string[];
  message: string;
}

export const signatures: readonly Signature[] = [
  {
    family: "Rail",
    tokens: ["border-s", "border-transparent", "aria-[current]:border-primary"],
    own: [
      "packages/brand-core/src/recipes.ts",
      "packages/brand-svelte/src/lib/components/rail.svelte",
      "packages/brand-svelte/src/lib/components/rail-item.svelte",
      "packages/brand-svelte/src/lib/components/rail-group.svelte",
      "packages/brand-astro/src/components/rail.astro",
      "packages/brand-astro/src/components/rail-item.astro",
      "packages/brand-astro/src/components/rail-group.astro",
    ],
    message: "This is the Rail item. Compose `Rail` (`hmziq-brand show Rail`).",
  },
];

const owns = (file: string, own: readonly string[]): boolean =>
  own.some((path) => file === path || file.endsWith(`/${path}`));

const interpolation = /\{[^}]*\}/g;
const quoted = /'([^']*)'|`([^`]*)`/g;

function units(list: ClassList): { at: number; text: string }[] {
  if (list.kind === "attribute") {
    const raw = list.parts.map((part) => part.text).join(" ");
    const literal = raw.replace(interpolation, " ");
    const inside = [...raw.matchAll(quoted)].map((m) => m[1] ?? m[2] ?? "").join(" ");
    return [{ at: list.parts[0]?.at ?? list.at, text: `${literal} ${inside}` }];
  }
  return list.parts;
}

function hits(unit: { at: number; text: string }, active: readonly Signature[]): Signature[] {
  const present = new Set(unit.text.split(/\s+/));
  return active.filter((signature) => signature.tokens.every((token) => present.has(token)));
}

export function primitiveCopy(file: string, source: string): Finding[] {
  const active = signatures.filter((signature) => !owns(file, signature.own));
  if (active.length === 0) return [];
  const text = blankComments(file, source);
  return classLists(text)
    .flatMap((list) => units(list))
    .flatMap((unit) =>
      hits(unit, active).map((signature) => ({
        rule: "primitive-copy" as const,
        file,
        line: lineAt(source, unit.at),
        message: signature.message,
        snippet: unit.text.trim().replace(/\s+/g, " ").slice(0, 120),
      })),
    );
}
