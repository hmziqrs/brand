import { blankComments } from "../classes.ts";
import { lineAt } from "../files.ts";
import type { Finding } from "../types.ts";

const switchRole = /\brole\s*=\s*["']switch["']/;
const pillRadius = /\brounded-pill\b/;
const triggerSlot = /data-slot\s*=\s*["'][\w-]*-trigger["']/;
const controlTagStart =
  /<(?:button|input|select|textarea|Button|IconButton|Input|[\w.]*\.Trigger|[\w.]*Primitive\.[\w.]+)\b/g;
const classCallStart = /\b(?:cn|clsx|cva|tv|twMerge)\(/g;

export const pillMessage = "use rounded-control on controls, not rounded-pill";

export function readTagEnd(src: string, from: number): number {
  let quote = "";
  let braces = 0;
  for (let i = from; i < src.length; i++) {
    const c = src[i] ?? "";
    if (quote !== "") {
      if (c === quote) quote = "";
      continue;
    }
    if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "{") braces++;
    else if (c === "}") braces = Math.max(0, braces - 1);
    else if (c === ">" && braces === 0) return i + 1;
  }
  return src.length;
}

function readParenEnd(src: string, openIndex: number): number {
  let depth = 0;
  let quote = "";
  for (let i = openIndex; i < src.length; i++) {
    const c = src[i] ?? "";
    if (quote !== "") {
      if (c === quote && src[i - 1] !== "\\") quote = "";
      continue;
    }
    if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return i;
  }
  return src.length;
}

function triggerClassName(clean: string): string | undefined {
  for (const match of clean.matchAll(controlTagStart)) {
    const end = readTagEnd(clean, match.index + match[0].length);
    const tag = clean.slice(match.index, end);
    if (!triggerSlot.test(tag)) continue;
    const hit = /class(?:Name)?\s*=\s*\{([A-Za-z_$][\w$]*)\s*\(/.exec(tag);
    if (hit?.[1]) return hit[1];
  }
  return undefined;
}

export function controls(file: string, source: string): Finding[] {
  if (!/\.(?:svelte|astro|tsx|jsx|html)$/.test(file)) return [];
  const clean = blankComments(file, source);
  const found: Finding[] = [];
  const seen = new Set<number>();
  const add = (at: number, snippet: string) => {
    const line = lineAt(clean, at);
    if (seen.has(line)) return;
    seen.add(line);
    found.push({ rule: "controls", file, line, message: pillMessage, snippet });
  };
  for (const match of clean.matchAll(controlTagStart)) {
    const end = readTagEnd(clean, match.index + match[0].length);
    const tag = clean.slice(match.index, end);
    if (switchRole.test(tag)) continue;
    const hit = pillRadius.exec(tag);
    if (hit) add(match.index + hit.index, hit[0]);
  }
  if (triggerSlot.test(clean)) {
    const fnName = triggerClassName(clean);
    found.push(...triggerClasses(file, clean, fnName, seen));
  }
  return found;
}

function triggerClasses(file: string, clean: string, fnName: string | undefined, seen: Set<number>): Finding[] {
  const found: Finding[] = [];
  for (const call of clean.matchAll(classCallStart)) {
    const open = call.index + call[0].length - 1;
    const before = clean.slice(Math.max(0, call.index - 80), call.index);
    if (fnName !== undefined && !before.includes(fnName) && !/trigger/i.test(before)) continue;
    const close = readParenEnd(clean, open);
    const args = clean.slice(open + 1, close);
    const hit = pillRadius.exec(args);
    if (!hit) continue;
    const at = open + 1 + hit.index;
    const line = lineAt(clean, at);
    if (seen.has(line)) continue;
    seen.add(line);
    found.push({ rule: "controls", file, line, message: pillMessage, snippet: hit[0] });
  }
  return found;
}
