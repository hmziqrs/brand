import type { Hue } from "./color.ts";

export type TagVariant = "soft" | "solid" | "outline";

export type Tone = Hue | "brand" | "success" | "warning" | "info" | "destructive";

export const softTone: Record<Tone, string> = {
  red: "bg-red/10 text-red dark:bg-red/20",
  orange: "bg-orange/10 text-orange-ink dark:bg-orange/20",
  brand: "bg-brand/10 text-brand-ink dark:bg-brand/20",
  yellow: "bg-yellow/10 text-yellow dark:bg-yellow/20",
  green: "bg-green/10 text-green dark:bg-green/20",
  teal: "bg-teal/10 text-teal dark:bg-teal/20",
  blue: "bg-blue/10 text-blue dark:bg-blue/20",
  purple: "bg-purple/10 text-purple dark:bg-purple/20",
  pink: "bg-pink/10 text-pink dark:bg-pink/20",
  success: "bg-success/10 text-success dark:bg-success/20",
  warning: "bg-warning/10 text-warning dark:bg-warning/20",
  info: "bg-info/10 text-info dark:bg-info/20",
  destructive: "bg-destructive/10 text-destructive dark:bg-destructive/20",
};

export const textTone: Record<Tone, string> = {
  red: "text-red",
  orange: "text-orange-ink",
  brand: "text-brand-ink",
  yellow: "text-yellow",
  green: "text-green",
  teal: "text-teal",
  blue: "text-blue",
  purple: "text-purple",
  pink: "text-pink",
  success: "text-success",
  warning: "text-warning",
  info: "text-info",
  destructive: "text-destructive",
};

export const solidTone: Record<Tone, string> = {
  red: "bg-red text-background",
  orange: "bg-orange text-on-orange",
  brand: "bg-brand text-on-brand",
  yellow: "bg-yellow text-background",
  green: "bg-green text-background",
  teal: "bg-teal text-background",
  blue: "bg-blue text-background",
  purple: "bg-purple text-background",
  pink: "bg-pink text-background",
  success: "bg-success text-background",
  warning: "bg-warning text-background",
  info: "bg-info text-background",
  destructive: "bg-destructive text-background",
};

export function tagSurface(variant: TagVariant = "soft", tone?: Tone): string {
  if (variant === "solid") return tone ? solidTone[tone] : "bg-primary text-primary-foreground";
  if (variant === "outline")
    return tone ? `border border-current ${textTone[tone]}` : "border border-border text-foreground";
  return tone ? softTone[tone] : "bg-secondary text-secondary-foreground";
}

export type CategoryTone = "teal" | "purple" | "pink";

export const categoryTones: readonly CategoryTone[] = ["teal", "purple", "pink"];

function nameHash(name: string): number {
  let h = 0x811c9dc5;
  for (const ch of name.trim().toLowerCase()) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function toneFor(name: string, palette: readonly CategoryTone[] = categoryTones): CategoryTone {
  const tones = palette.length ? palette : categoryTones;
  return tones[nameHash(name) % tones.length] ?? "teal";
}
