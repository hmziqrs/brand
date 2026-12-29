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
    family: "Chip",
    tokens: ["rounded-full", "border", "aria-pressed:border-foreground"],
    own: [
      "packages/brand-core/src/recipes.ts",
      "packages/brand-svelte/src/lib/components/chip.svelte",
      "packages/brand-astro/src/components/chip.astro",
    ],
    message: "This is the Chip pill. Compose `Chip` (`hmziq-brand show Chip`).",
  },
  {
    family: "TabStrip",
    tokens: ["-mb-px", "border-b-2", "border-primary"],
    own: [
      "packages/brand-core/src/recipes.ts",
      "packages/brand-svelte/src/lib/components/tab-strip.svelte",
      "packages/brand-astro/src/components/tab-strip.astro",
    ],
    message: "This is the TabStrip line tab. Compose `TabStrip` (`hmziq-brand show TabStrip`).",
  },
  {
    family: "TabStrip",
    tokens: ["-mb-px", "border-b-2", "aria-[selected=true]:border-primary"],
    own: [
      "packages/brand-core/src/recipes.ts",
      "packages/brand-svelte/src/lib/components/tab-strip.svelte",
      "packages/brand-astro/src/components/tab-strip.astro",
    ],
    message: "This is the TabStrip line tab. Compose `TabStrip` (`hmziq-brand show TabStrip`).",
  },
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

const vendorDir = /(?:^|\/)(?:ui|starwind)\//;
const vendoredBadge = /(["'])[^"'\n]*\/(?:ui|starwind)\/badge(?:[/.][^"'\n]*)?\1/g;

function badgeImports(file: string, source: string): Finding[] {
  if (vendorDir.test(file) || !source.includes("/badge")) return [];
  return [...source.matchAll(vendoredBadge)].map((match) => ({
    rule: "primitive-copy" as const,
    file,
    line: lineAt(source, match.index ?? 0),
    message: "Badge stays inside ui/. Compose `Tag` (`hmziq-brand show Tag`).",
    snippet: match[0].slice(0, 120),
  }));
}

const tabsEngine = /(["'])[^"'\n]*\/(?:ui|starwind)\/tabs(?:[/.][^"'\n]*)?\1/g;
const tabsEngineHomes = [
  "packages/brand-svelte/src/lib/components/tab-strip.svelte",
  "packages/brand-astro/src/components/tab-strip.astro",
  "apps/site/src/demos/tab-strip/tabs.svelte",
  "apps/site/src/demos/tab-strip/tabs.astro",
  "boilerplates/astro-app/src/pages/kit/ui.astro",
];

function tabsEngineImports(file: string, source: string): Finding[] {
  if (vendorDir.test(file) || !source.includes("/tabs")) return [];
  if (tabsEngineHomes.some((home) => file === home || file.endsWith(`/${home}`))) return [];
  return [...source.matchAll(tabsEngine)].map((match) => ({
    rule: "primitive-copy" as const,
    file,
    line: lineAt(source, match.index ?? 0),
    message: 'The Tabs engine stays behind TabStrip driver="panel". Compose `TabStrip` (`hmziq-brand show TabStrip`).',
    snippet: match[0].slice(0, 120),
  }));
}

export function primitiveCopy(file: string, source: string): Finding[] {
  const clean = blankComments(file, source);
  return [...badgeImports(file, clean), ...tabsEngineImports(file, clean), ...copies(file, source, clean)];
}

function copies(file: string, source: string, text: string): Finding[] {
  if (
    !text.includes("aria-pressed:border-foreground") &&
    !text.includes("-mb-px") &&
    !text.includes("aria-[current]:border-primary")
  )
    return [];
  const active = signatures.filter((signature) => !owns(file, signature.own));
  if (active.length === 0) return [];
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
