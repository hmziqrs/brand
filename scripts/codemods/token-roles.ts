// Moves class lists onto the token roles (shadow, radius, type, spacing) and lists what needs a hand decision:
//   bun scripts/codemods/token-roles.ts --only shadow|radius|type|spacing [--root <dir>]... [--dry] [--review <file>] [--stock]

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { blankComments, classLists } from "../../packages/brand-check/src/classes.js";
import { rel, walkFiles } from "../registry-lib.ts";

type Mode = "shadow" | "radius" | "type" | "spacing";
type Token = { at: number; text: string; prefix: string; utility: string; bang: string; trail: string };
type Edit = { at: number; end: number; text: string };

const repo = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i > -1 ? args[i + 1] : undefined;
};
const modes: Mode[] = ["shadow", "radius", "type", "spacing"];
const only = flag("only") as Mode;
if (!modes.includes(only)) {
  console.error(`--only must be one of ${modes.join(", ")}`);
  process.exit(1);
}
const rootArgs = args.flatMap((a, i) => (args[i - 1] === "--root" ? [a] : []));
const roots = (rootArgs.length ? rootArgs : ["packages/brand-astro/src", "packages/brand-core/src", "packages/brand-svelte/src/lib", "boilerplates", "apps/site/src"]).map((r) =>
  resolve(repo, r),
);
const dry = args.includes("--dry");
const reviewFile = flag("review");
const withStock = args.includes("--stock");

const isStock = (path: string): boolean =>
  (path.startsWith("packages/brand-astro/src/starwind/") ||
    (path.startsWith("packages/brand-svelte/src/lib/ui/") && !path.startsWith("packages/brand-svelte/src/lib/ui/combobox/"))) &&
  !path.endsWith(".stories.svelte");

const EXTENSIONS = /\.(astro|svelte|ts|tsx|js|css)$/;
const side = "(?:-(?:t|b|l|r|s|e|tl|tr|bl|br|ss|se|es|ee))?";
const rhythm = "p|px|py|ps|pe|pt|pr|pb|pl|m|mx|my|ms|me|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y";
const steps = [0, 1, 2, 3, 4, 6, 8, 12, 16, 24, 32];
const geometry = (value: string): boolean => /\d(?:em|cqw|cqi|cqh|pt|%)(?![\w])/.test(value.replace(/rem/g, ""));
const looksLikeClasses = (text: string): boolean => {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every((t) => /^[!-]?[a-z0-9@[\]()&>*:_/.%#,=+'"~|-]+$/.test(t)) && tokens.some((t) => t.includes("-"));
};

function split(at: number, text: string): Token {
  let depth = 0;
  let cut = -1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "[" || c === "(") depth++;
    else if (c === "]" || c === ")") depth--;
    else if (c === ":" && depth === 0) cut = i;
  }
  const rest = text.slice(cut + 1);
  const bang = rest.startsWith("!") ? "!" : "";
  const trail = rest.length > 1 && rest.endsWith("!") ? "!" : "";
  return { at, text, prefix: text.slice(0, cut + 1), utility: rest.slice(bang.length, rest.length - trail.length), bang, trail };
}

const rebuild = (t: Token, utility: string): string => t.prefix + t.bang + utility + t.trail;

function nearestStep(value: number): number {
  if (value >= 32) return 32;
  const hi = steps.find((s) => s >= value) ?? 32;
  const lo = [...steps].reverse().find((s) => s <= value) ?? 0;
  if (hi === lo) return hi;
  return value - lo < hi - value ? lo : hi;
}

const namedSizes: [string, number][] = [["xs", 12], ["sm", 14], ["base", 16], ["lg", 18], ["xl", 20]];
function nearestSize(px: number): string {
  let best = namedSizes[0];
  for (const entry of namedSizes) if (Math.abs(entry[1] - px) <= Math.abs(best[1] - px)) best = entry;
  return `text-${best[0]}`;
}
const clampRoles: Record<string, string> = {
  "clamp(2.25rem,3.6vw,3.25rem)": "text-title",
  "clamp(2rem,3.6vw,3rem)": "text-headline",
  "clamp(1.125rem,1.6vw,1.375rem)": "text-lg",
  "clamp(1.25rem,2.2vw,1.75rem)": "text-xl",
  "clamp(3rem,7vw,5rem)": "text-display",
  "clamp(18px,1.6vw,21px)": "text-lede",
};

type Context = { tokens: Token[]; strong: boolean; tag: string | null };
type Verdict = { to: string | null; review?: string };

const has = (ctx: Context, pattern: RegExp): boolean => ctx.tokens.some((t) => pattern.test(t.utility));

function shadow(t: Token, ctx: Context): Verdict | null {
  const u = t.utility;
  if (u === "shadow") return ctx.strong ? { to: "shadow-raised" } : null;
  if (/^shadow-(?:2xs|xs|sm)$/.test(u)) return { to: "shadow-raised" };
  if (u === "shadow-md") return { to: "shadow-overlay", review: "shadow-md: shadow-overlay if it floats, shadow-none if it sits in the page" };
  if (/^shadow-(?:lg|xl|2xl)$/.test(u)) return { to: "shadow-overlay" };
  if (u.startsWith("shadow-[")) return { to: null, review: "arbitrary shadow: decide by hand (plan 3.2)" };
  return null;
}

function radius(t: Token, ctx: Context): Verdict | null {
  const u = t.utility;
  const named = u.match(new RegExp(`^rounded(${side})(?:-(xs|sm|md|lg|xl|2xl|3xl|4xl))?$`));
  if (named) {
    const [, edge, size] = named;
    if (!size && !ctx.strong) return null;
    if (size === "4xl") return { to: `rounded${edge}-pill` };
    const floating = has(ctx, /^(?:bg-popover|shadow-overlay|shadow-(?:md|lg|xl|2xl))$/);
    if (floating) return { to: `rounded${edge}-overlay`, review: "floating panel: rounded-overlay" };
    if (!size || ["xs", "sm", "md", "lg"].includes(size)) {
      const control = ["a", "button", null].includes(ctx.tag);
      const buttonLike =
        control && has(ctx, /^inline-flex$/) && has(ctx, /^h-(?:8|9|10)$/) && has(ctx, /^(?:bg-(?!clip|cover|contain|center|no-repeat|fixed|gradient|transparent|none)\S+|border)$/);
      if (buttonLike && size !== "xs") return { to: `rounded${edge}-button`, review: "styled as a button: rounded-button" };
      if (size === "lg") {
        const padded = has(ctx, /^p[xy]?-(?:[4-9]|1\d|2\d|3\d)$/);
        const card = (has(ctx, /^border$/) && padded) || has(ctx, /^(?:aspect-\S+|overflow-hidden)$/);
        return card ? { to: `rounded${edge}-card`, review: "rounded-lg with border and padding or media: rounded-card" } : { to: `rounded${edge}-control`, review: "rounded-lg: kept as rounded-control" };
      }
      return { to: `rounded${edge}-control` };
    }
    return { to: `rounded${edge}-card` };
  }
  const arbitrary = u.match(new RegExp(`^rounded${side}-\\[(.+)\\]$`));
  if (arbitrary && !/^(?:inherit|[\d.]+%|[\d.]+em)$/.test(arbitrary[1]) && !/var\(--radius-/.test(arbitrary[1]))
    return { to: null, review: "arbitrary radius: a role, or a percent on elements of 16px or less (plan 4.3)" };
  return null;
}

function spacing(t: Token): Verdict | null {
  const m = t.utility.match(new RegExp(`^(-?)(${rhythm})-(\\d+(?:\\.\\d+)?)$`));
  if (!m) return /^(?:p|px|py|ps|pe|pt|pr|pb|pl)-px$/.test(t.utility) ? { to: null, review: "padding px: a whole step (plan 6.3)" } : null;
  const value = Number(m[3]);
  if (steps.includes(value)) return null;
  const step = nearestStep(value);
  const to = `${m[1]}${m[2]}-${step}`;
  return Math.abs(step - value) * 4 >= 16 ? { to, review: `spacing ${value} -> ${step} moves ${(step - value) * 4}px` } : { to };
}

const weights: Record<string, string> = {
  "font-bold": "font-semibold",
  "font-extrabold": "font-semibold",
  "font-black": "font-semibold",
  "font-light": "font-normal",
  "font-extralight": "font-normal",
  "font-thin": "font-normal",
  "font-[500]": "font-medium",
  "font-[600]": "font-semibold",
  "font-[400]": "font-normal",
};

function typeList(ctx: Context, edits: Map<Token, Verdict>): void {
  const base = (u: string): Token | undefined => ctx.tokens.find((t) => t.prefix === "" && t.utility === u);
  const relaxed = base("leading-relaxed");
  const codeLeading = ctx.tokens.find((t) => t.prefix === "" && /^leading-\[1\.(?:6|7|75|8|9)\]$/.test(t.utility));
  if (relaxed && base("text-base")) edits.set(base("text-base"), { to: "text-body" });
  else if (relaxed && base("text-lg")) edits.set(base("text-lg"), { to: "text-lede" });
  else if (codeLeading && base("font-mono") && base("text-sm")) edits.set(base("text-sm"), { to: "text-code" });
  let dropped = false;
  for (const t of ctx.tokens) {
    if (edits.has(t)) continue;
    const u = t.utility;
    if (/^leading-(?:[\w.]+|\[[^\]\s]+\])$/.test(u) && u !== "leading-none") {
      edits.set(t, { to: "" });
      dropped = true;
    } else if (/^\[line-height:(.+)\]$/.test(u) && !geometry(u)) {
      edits.set(t, { to: "" });
      dropped = true;
    } else if (/^-?tracking-(?:[\w.]+|\[[^\]\s]+\])$/.test(u)) {
      edits.set(t, { to: "" });
      dropped = true;
    } else if (weights[u]) edits.set(t, { to: weights[u] });
    else if (/^font-\[\d[^\]]*\]$/.test(u)) edits.set(t, { to: null, review: "arbitrary weight: font-normal, font-medium or font-semibold" });
    else if (u === "text-2xl") edits.set(t, { to: "text-xl", review: "text-2xl: text-section if it is a site h1/h2" });
    else if (u === "text-3xl") edits.set(t, { to: "text-section" });
    else if (u === "text-4xl") edits.set(t, { to: "text-section", review: "text-4xl: text-title if it is an h1" });
    else if (u === "text-5xl") edits.set(t, { to: "text-title", review: "text-5xl: text-figure for numbers, text-headline for a doc h1" });
    else if (/^text-[6-9]xl$/.test(u)) edits.set(t, { to: "text-display", review: `${u}: logo drawings keep their size by ignore directive` });
    else {
      const arbitrary = u.match(/^text-\[(.+)\]$/);
      if (!arbitrary || !/\d/.test(arbitrary[1]) || geometry(arbitrary[1]) || /^(?:color:|var\(--(?!text)|#|oklch|rgb|hsl)/.test(arbitrary[1])) continue;
      const length = arbitrary[1].match(/^([\d.]+)(px|rem)$/);
      if (length) edits.set(t, { to: nearestSize(Number(length[1]) * (length[2] === "rem" ? 16 : 1)) });
      else if (clampRoles[arbitrary[1]]) edits.set(t, { to: clampRoles[arbitrary[1]] });
      else edits.set(t, { to: null, review: "arbitrary size: pick the nearest style" });
    }
  }
  const sized = ctx.tokens.some((t) => /^text-(?:xs|sm|base|lg|xl|lede|body|code|section|headline|title|figure|display|[2-9]xl|\[)/.test(edits.get(t)?.to ?? t.utility));
  if (dropped && !sized) {
    const first = ctx.tokens.find((t) => edits.get(t)?.to === "");
    edits.set(first, { to: "", review: "leading or tracking dropped with no size: add text-body if it is reading text" });
  }
}

function collapse(ctx: Context, edits: Map<Token, Verdict>): void {
  const after = (t: Token): string => edits.get(t)?.to ?? t.utility;
  const property = (u: string): string | null => u.match(new RegExp(`^-?(${rhythm})-`))?.[1] ?? null;
  for (const t of ctx.tokens) {
    if (!t.prefix || edits.get(t)?.to === "") continue;
    const p = property(after(t));
    if (!p) continue;
    const same = ctx.tokens.filter((o) => o !== t && property(after(o)) === p && edits.get(o)?.to !== "");
    const baseToken = same.find((o) => o.prefix === "" && after(o) === after(t));
    if (baseToken && same.length === 1 && (edits.has(t) || edits.has(baseToken))) edits.set(t, { to: "", review: `${t.text} now equals the base, dropped` });
  }
}

const lineOf = (source: string, index: number): number => source.slice(0, index).split("\n").length;
const ignored = (source: string): Set<number> => {
  const lines = new Set<number>();
  source.split("\n").forEach((line, i) => {
    if (/brand-check-ignore-next-line\s+scale\b/.test(line)) lines.add(i + 2);
  });
  return lines;
};

const review: string[] = [];
let filesChanged = 0;
let rewritten = 0;

for (const root of roots) {
  for (const file of walkFiles(root)) {
    const path = rel(repo, file);
    if (!EXTENSIONS.test(file) || /\/(?:node_modules|dist|\.astro|\.svelte-kit|\.changeset)\//.test(`/${path}`)) continue;
    if (!withStock && isStock(path)) continue;
    const source = readFileSync(file, "utf8");
    const css = file.endsWith(".css");
    const skip = ignored(source);
    const edits: Edit[] = [];
    for (const list of classLists(blankComments(source, css), { calls: ["cn", "clsx", "cx", "twMerge", "twJoin", "tv"] })) {
      if (list.kind === "literal" && !looksLikeClasses(list.text)) continue;
      const before = source.slice(Math.max(0, list.at - 400), list.at);
      const tag = list.kind === "attribute" || list.kind === "group" ? (before.match(/<([a-zA-Z][\w.-]*)(?![\s\S]*<[a-zA-Z])/)?.[1]?.toLowerCase() ?? null) : null;
      const tokens: Token[] = list.parts.flatMap((part: { at: number; text: string }) =>
        [...part.text.matchAll(/\S+/g)].map((m) => split(part.at + (m.index ?? 0), m[0])),
      );
      const ctx: Context = { tokens: tokens.filter((t) => !skip.has(lineOf(source, t.at))), strong: list.kind !== "literal", tag };
      const verdicts = new Map<Token, Verdict>();
      if (only === "type") typeList(ctx, verdicts);
      else
        for (const t of ctx.tokens) {
          const v = only === "shadow" ? shadow(t, ctx) : only === "radius" ? radius(t, ctx) : spacing(t);
          if (v) verdicts.set(t, v);
        }
      if (only === "spacing") collapse(ctx, verdicts);
      for (const [t, v] of verdicts) {
        const line = `${path}:${lineOf(source, t.at)}`;
        if (v.review) review.push(`${line}  ${t.text}${v.to === null ? "" : ` -> ${v.to === "" ? "(removed)" : rebuild(t, v.to)}`}  ${v.review}`);
        if (v.to === null) continue;
        if (v.to !== "") {
          edits.push({ at: t.at, end: t.at + t.text.length, text: rebuild(t, v.to) });
          continue;
        }
        let at = t.at;
        let end = t.at + t.text.length;
        if (/[ \t]/.test(source[at - 1] ?? "")) while (/[ \t]/.test(source[at - 1] ?? "")) at--;
        else while (/[ \t]/.test(source[end] ?? "")) end++;
        edits.push({ at, end, text: "" });
      }
    }
    if (css || /\.(astro|svelte)$/.test(file)) {
      const blank = blankComments(source, css);
      const blocks = css ? [{ at: 0, body: blank }] : [...blank.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => ({ at: (m.index ?? 0) + m[0].indexOf(m[1]), body: m[1] }));
      const wanted = only === "shadow" ? /(?<![\w-])box-shadow\s*:\s*([^;}\n]+)/g : only === "radius" ? /(?<![\w-])border(?:-[a-z]+-[a-z]+)?-radius\s*:\s*([^;}\n]+)/g : null;
      if (wanted)
        for (const { at, body } of blocks)
          for (const m of body.matchAll(wanted)) {
            if (/^(?:0|none|inherit|var\(--(?:radius|shadow)-[a-z]+\))$/.test(m[1].trim())) continue;
            review.push(`${path}:${lineOf(source, at + (m.index ?? 0))}  ${m[0].trim()}  raw CSS: decide by hand`);
          }
    }
    if (!edits.length) continue;
    edits.sort((a, b) => b.at - a.at);
    let next = source;
    for (const e of edits) next = next.slice(0, e.at) + e.text + next.slice(e.end);
    filesChanged += 1;
    rewritten += edits.length;
    if (dry) console.log(`would rewrite ${edits.length} in ${path}`);
    else writeFileSync(file, next);
  }
}

console.log(`${dry ? "Would rewrite" : "Rewrote"} ${rewritten} ${only} classes in ${filesChanged} files.`);
if (review.length) {
  if (reviewFile) {
    writeFileSync(resolve(reviewFile), `${review.join("\n")}\n`);
    console.log(`${review.length} lines to review in ${reviewFile}`);
  } else {
    console.log("Review by hand:");
    for (const line of review) console.log(`  ${line}`);
  }
}
