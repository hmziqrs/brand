import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { blankComments, classLists, utilityOf, type ClassList } from "../classes.ts";
import { lineAt } from "../files.ts";
import type { Finding } from "../types.ts";

export const message = "Tailwind generates nothing for this class: the utility or its value is not in the theme";
const varMessage =
  "this custom property is declared nowhere: not a theme token, not set in any stylesheet, style or script";

export interface Tailwind {
  known: (candidate: string) => boolean;
  utility: (candidate: string) => boolean;
  warm?: (candidates: readonly string[]) => void;
  defined: Set<string>;
  vars: Set<string>;
}

type TailwindNode = {
  __unstable__loadDesignSystem(
    css: string,
    options: { base: string },
  ): Promise<{
    theme: { entries(): Iterable<[string, unknown]> };
    candidatesToCss(candidates: string[]): (string | null)[];
    parseCandidate(candidate: string): Iterable<unknown>;
  }>;
  compile(
    css: string,
    options: { base: string; onDependency: () => void },
  ): Promise<{ build(candidates: string[]): string }>;
};

function resolveNode(from: string) {
  const require = createRequire(from);
  for (const host of [null, "@tailwindcss/vite", "@tailwindcss/postcss", "@tailwindcss/cli"]) {
    try {
      return (host ? createRequire(require.resolve(host)) : require).resolve("@tailwindcss/node");
    } catch {}
  }
  throw new Error(
    `The classes rule needs Tailwind v4 (@tailwindcss/node, or @tailwindcss/vite) installed where ${from} can resolve it`,
  );
}

const selector = /\.(-?[_a-zA-Z][\w-]*)/g;
const styleBlock = /<style\b[^>]*>([\s\S]*?)<\/style>/g;
const quotedSelector = /["'`][^"'`\n]*?\.(-?[_a-zA-Z][\w-]*)/g;
const classListCall = /classList\.(?:add|remove|toggle|replace|contains)\(([^)]*)\)/g;
const declaredVar = /(?:--([\w-]+)["'`]?\s*:|setProperty\(\s*["'`]--([\w-]+)|style:--([\w-]+))/g;
const runtimeVar = /^(?:(?:tw|bits|radix|reka|embla|starwind|anchor|available)-|transform-origin$)/;

function harvestClassListCalls(source: string, into: Set<string>): void {
  if (!source.includes("classList.")) return;
  for (const m of source.matchAll(classListCall)) {
    for (const q of (m[1] ?? "").matchAll(/["'`]([\w-]+)["'`]/g)) {
      if (q[1] !== undefined) into.add(q[1]);
    }
  }
}

export function harvest(file: string, source: string, into: Set<string>, vars: Set<string>) {
  if (source.includes("--")) {
    for (const m of source.matchAll(declaredVar)) {
      const name = m[1] ?? m[2] ?? m[3];
      if (name !== undefined) vars.add(name);
    }
  }
  const text = blankComments(file, source);
  const css = file.endsWith(".css") ? text : [...text.matchAll(styleBlock)].map((m) => m[1] ?? "").join("\n");
  for (const m of css.matchAll(selector)) if (m[1] !== undefined) into.add(m[1]);
  if (file.endsWith(".css")) return;
  if (source.includes(".")) {
    for (const m of source.matchAll(quotedSelector)) if (m[1] !== undefined) into.add(m[1]);
  }
  harvestClassListCalls(source, into);
}

function makeKnown(
  design: Awaited<ReturnType<TailwindNode["__unstable__loadDesignSystem"]>>,
): Pick<Tailwind, "known" | "warm"> {
  const cache: Map<string, boolean> = new Map();
  const known = (candidate: string): boolean => {
    let ok = cache.get(candidate);
    if (ok === undefined) {
      try {
        ok = design.candidatesToCss([candidate])[0] != null;
      } catch {
        ok = false;
      }
      cache.set(candidate, ok);
    }
    return ok;
  };
  const warm = (candidates: readonly string[]): void => {
    const batch: string[] = [];
    const seen: Set<string> = new Set();
    for (const candidate of candidates) {
      if (cache.has(candidate) || seen.has(candidate)) continue;
      seen.add(candidate);
      batch.push(candidate);
    }
    if (batch.length === 0) return;
    try {
      const results = design.candidatesToCss(batch);
      for (let i = 0; i < batch.length; i++) {
        const candidate = batch[i];
        if (candidate !== undefined) cache.set(candidate, results[i] != null);
      }
    } catch {
      for (const candidate of batch) known(candidate);
    }
  };
  return { known, warm };
}

export async function loadTailwind(stylesheet: string | readonly string[], cwd: string): Promise<Tailwind> {
  const sheets = (typeof stylesheet === "string" ? [stylesheet] : [...stylesheet]).map((s) => resolve(cwd, s));
  const firstSheet = sheets[0];
  if (firstSheet === undefined) throw new Error("The classes rule needs a stylesheet");
  const node: TailwindNode = await import(pathToFileURL(resolveNode(firstSheet)).href);
  const css = sheets.map((s) => `@import ${JSON.stringify(s)};`).join("\n");
  const base = dirname(firstSheet);
  const [design, compiled, sheetSources] = await Promise.all([
    node.__unstable__loadDesignSystem(css, { base }),
    node.compile(css, { base, onDependency: () => {} }),
    Promise.all(sheets.map((sheet) => readFile(sheet, "utf8"))),
  ]);
  const defined: Set<string> = new Set();
  const vars: Set<string> = new Set();
  for (const [key] of design.theme.entries()) vars.add(key.slice(2));
  harvest("built.css", compiled.build([]), defined, vars);
  for (let i = 0; i < sheets.length; i++) {
    const sheet = sheets[i];
    if (sheet !== undefined) harvest(sheet, sheetSources[i] ?? "", defined, vars);
  }
  const { known, warm } = makeKnown(design);
  const utilityCache: Map<string, boolean> = new Map();
  const utility = (candidate: string): boolean => {
    let ok = utilityCache.get(candidate);
    if (ok === undefined) {
      try {
        ok = [...design.parseCandidate(candidate)].length > 0;
      } catch {
        ok = false;
      }
      utilityCache.set(candidate, ok);
    }
    return ok;
  };
  return { known, utility, warm, defined, vars };
}

const notClasses = (source: string, at: number, length: number) =>
  /(?:[!=]==?|\bcase|\bin)\s*$/.test(source.slice(Math.max(0, at - 12), at - 1)) ||
  /^\s*(?:[!=]==?|:(?!:)|\bin\b)/.test(source.slice(at + length + 1, at + length + 8));

function collectQuoted(
  expression: string,
  part: { at: number; text: string },
  start: number,
  source: string,
  out: { at: number; text: string }[],
) {
  for (const q of expression.matchAll(/'([^'\n]*)'|`([^`]*)`|"([^"\n]*)"/g)) {
    const inner = q[1] ?? q[2] ?? q[3] ?? "";
    const at = part.at + start + (q.index ?? 0) + 1;
    if (!notClasses(source, at, inner.length))
      out.push({ at, text: inner.replace(/\$\{[^}]*\}/g, (m) => " ".repeat(m.length)) });
  }
}

function attributeParts(part: { at: number; text: string }, source: string) {
  const out: { at: number; text: string }[] = [];
  let text = "";
  let depth = 0;
  let start = 0;
  for (let i = 0; i < part.text.length; i++) {
    const c = part.text[i];
    if (c === "{") {
      if (depth++ === 0) start = i;
      text += " ";
    } else if (c === "}" && depth > 0) {
      if (--depth === 0) {
        collectQuoted(part.text.slice(start, i + 1), part, start, source, out);
      }
      text += " ";
    } else text += depth ? " " : c;
  }
  out.push({ at: part.at, text });
  return out;
}

const classLike = /^[!-]?[a-z0-9@[\]()&>*:_/.%#,=+'"~|-]+$/;

type ClassContext = {
  file: string;
  source: string;
  text: string;
  tailwind: Tailwind;
  declared: { defined: Set<string>; vars: Set<string> };
  ban: ReadonlySet<string> | undefined;
  found: Finding[];
  custom: (u: string) => boolean;
  variantName: (token: string) => boolean;
  undeclared: (token: string) => string[];
};

function tokenMatches(part: { at: number; text: string }, text: string) {
  return [...part.text.matchAll(/\S+/g)].filter((m) => {
    const start = part.at + (m.index ?? 0);
    const end = start + m[0].length;
    return (
      !/[-:/[(]$/.test(m[0]) &&
      !/[{}'"`$\\]/.test(m[0]) &&
      text[end] !== "$" &&
      text[end] !== "{" &&
      text[start - 1] !== "}"
    );
  });
}

function literalCandidate(tokens: RegExpMatchArray[]): boolean {
  return tokens.length >= 2 && tokens.every((m) => classLike.test(m[0].replace(/\[[^\]]*\]/g, "[]")));
}

function literalPasses(tokens: RegExpMatchArray[], tailwind: Tailwind): boolean {
  if (!literalCandidate(tokens)) return false;
  return tokens.some((m) => tailwind.known(m[0]));
}

function reportToken(ctx: ClassContext, token: string, line: number, kind: ClassList["kind"], count: number) {
  const u = utilityOf(token);
  const base = u.split("/")[0] ?? u;
  if (ctx.ban?.has(base)) {
    ctx.found.push({
      rule: "classes",
      file: ctx.file,
      line,
      message: `banned class "${base}" in this scope`,
      snippet: token,
    });
    return;
  }
  if (ctx.custom(u)) return;
  if (ctx.tailwind.known(token)) {
    for (const name of ctx.undeclared(token))
      ctx.found.push({ rule: "classes", file: ctx.file, line, message: varMessage, snippet: `${token} (--${name})` });
    return;
  }
  if (!ctx.tailwind.utility(u) && !ctx.tailwind.known(u)) return;
  if (kind === "group" && count === 1 && ctx.variantName(token)) return;
  ctx.found.push({ rule: "classes", file: ctx.file, line, message, snippet: token });
}

type ParsedPart = {
  kind: ClassList["kind"];
  at: number;
  tokens: RegExpMatchArray[];
};

function collectParsedParts(ctx: ClassContext, list: ClassList): ParsedPart[] {
  let parts = list.parts;
  if (list.kind === "attribute")
    parts = parts.flatMap((p) => (p.text.includes("{") ? attributeParts(p, ctx.text) : [p]));
  else if (list.kind !== "apply") parts = parts.filter((p) => !notClasses(ctx.text, p.at, p.text.length));
  const out: ParsedPart[] = [];
  for (const part of parts) {
    const tokens = tokenMatches(part, ctx.text);
    if (tokens.length > 0) out.push({ kind: list.kind, at: part.at, tokens });
  }
  return out;
}

function collectWarmTokens(ctx: ClassContext, parsed: readonly ParsedPart[]): string[] {
  const out: string[] = [];
  for (const entry of parsed) {
    if (entry.kind === "literal" && !literalCandidate(entry.tokens)) continue;
    for (const m of entry.tokens) {
      const token = m[0];
      const u = utilityOf(token);
      const base = u.split("/")[0] ?? u;
      if (!ctx.ban?.has(base) && !ctx.custom(u)) out.push(token);
    }
  }
  return out;
}

export function classes(
  file: string,
  source: string,
  tailwind: Tailwind,
  declared: { defined: Set<string>; vars: Set<string> },
  ban?: ReadonlySet<string>,
): Finding[] {
  const text = blankComments(file, source);
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const ctx: ClassContext = {
    file,
    source,
    text,
    tailwind,
    declared,
    ban,
    found: [],
    custom: (u) => declared.defined.has(u) || tailwind.defined.has(u) || /^(?:group|peer)(?:\/[\w-]+)?$/.test(u),
    variantName: (token) => new RegExp(`(?:["'\\x60]|[\\s{,])${escape(token)}["'\\x60]?\\s*:`).test(text),
    undeclared: (token) => {
      if (!token.includes("--")) return [];
      return [...token.matchAll(/(?:var\(|\()--([\w-]+)/g)]
        .map((m) => m[1] ?? "")
        .filter(
          (name) => name !== "" && !runtimeVar.test(name) && !declared.vars.has(name) && !tailwind.vars.has(name),
        );
    },
  };
  const parsed = classLists(text).flatMap((list) => collectParsedParts(ctx, list));
  if (tailwind.warm !== undefined) tailwind.warm(collectWarmTokens(ctx, parsed));
  for (const entry of parsed) {
    if (entry.kind === "literal" && !literalPasses(entry.tokens, ctx.tailwind)) continue;
    for (const m of entry.tokens)
      reportToken(ctx, m[0], lineAt(ctx.source, entry.at + (m.index ?? 0)), entry.kind, entry.tokens.length);
  }
  return ctx.found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
}

const roundedClass = /^rounded(?:-(?!none$)[\w-]+)?$/;
const neutralFill = /^bg-(?:(?:muted|secondary)(?:\/\d+)?|foreground\/\d+)$/;
const paddingClass = /^p[xytrblse]?-/;
const cardOwners = new Set(["Card", "Glass", "OutlineCard"]);
const greyMessage =
  "ad-hoc card fill: a rounded neutral surface with padding; compose OutlineCard or Glass, which have no gray fill";

function ownerOf(text: string, at: number): string | undefined {
  const open = text.lastIndexOf("<", at);
  if (open < 0) return undefined;
  let quote = "";
  let braces = 0;
  for (let i = open + 1; i < at; i++) {
    const ch = text[i] ?? "";
    if (quote !== "") {
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "{") braces++;
    else if (ch === "}") braces = Math.max(0, braces - 1);
    else if (ch === ">" && braces === 0) return undefined;
  }
  return /^<([A-Za-z][\w.]*)/.exec(text.slice(open, open + 80))?.[1];
}

function greyGroups(text: string): string[] {
  const quoted = [...text.matchAll(/'([^']*)'|`([^`]*)`|"([^"]*)"/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? "");
  return [text.replace(/\{[^}]*\}/g, " "), ...quoted];
}

function isCardFill(group: string): boolean {
  const words = group.split(/\s+/).filter((word) => word !== "");
  const bare = words.map((word) => (word.split(":").at(-1) ?? word).replace(/^!/, ""));
  const has = (pattern: RegExp, list: readonly string[]) => list.some((word) => pattern.test(word));
  const fill = words.map((word) => word.replace(/^!/, ""));
  return has(roundedClass, bare) && has(neutralFill, fill) && has(paddingClass, bare);
}

function greyHits(file: string, source: string, text: string, part: { at: number; text: string }): Finding[] {
  const owner = ownerOf(text, part.at);
  if (owner !== undefined && cardOwners.has(owner)) return [];
  return greyGroups(part.text)
    .filter(isCardFill)
    .map((group) => ({
      rule: "grey-surface" as const,
      file,
      line: lineAt(source, part.at),
      message: greyMessage,
      snippet: group.trim().replace(/\s+/g, " ").slice(0, 120),
    }));
}

export function greySurface(file: string, source: string): Finding[] {
  if (!/\.(?:svelte|astro|tsx|jsx|html)$/.test(file) || /(?:^|\/)ui\//.test(file)) return [];
  if (!source.includes("rounded") || !source.includes("bg-")) return [];
  const text = blankComments(file, source);
  return classLists(text).flatMap((list) => list.parts.flatMap((part) => greyHits(file, source, text, part)));
}
