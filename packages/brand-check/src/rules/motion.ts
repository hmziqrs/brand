import { blankComments, classLists, splitToken } from "../classes.ts";
import { lineAt } from "../files.ts";
import type { Finding } from "../types.ts";
const interaction =
  /(?:^|-)(?:hover|active|focus|focus-visible|focus-within|pressed)$|:(?:hover|active|focus|focus-visible|focus-within)\]/;
const movement = /^-?(translate|scale|rotate)-/;
const interactionPseudo = /:(hover|active|focus|focus-visible|focus-within)\b/i;
const notInteractionPseudo = /:not\(\s*:(?:hover|active|focus|focus-visible|focus-within)\s*\)/gi;
const cssMovement = /transform\s*:\s*[^;}]*\b(?:translate|scale|rotate)/i;
const cssStandalone = /(?:^|[;{\s])(?:translate|scale|rotate)\s*:[^;}]*/i;
const cssWeight = /(?:^|[;{\s])font-weight\s*:\s*(?!inherit\b)[^;}]*/i;
const weight = /^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/;
const stateVariant = /^(?:dark|light|open|checked)$/;
const dataVariant = /^(?:group-|peer-)?(?:data|aria)-/;
const boxes = [
  /^(?:p|px|py|ps|pe|pt|pr|pb|pl|gap|gap-x|gap-y)-/,
  /^border(?:-[xytrblse])?(?:-\d+)?$/,
  /^text-(?:xs|sm|base|lg|xl|[2-9]xl|code|body|lede|section|headline|title|figure|display)$/,
  /^(?:leading|tracking)-/,
];

export const message = "moves on hover, press or focus; feedback is color only";
export const zoomMessage = "overlays fade in and out; zoom is banned";
export const slideMessage = "only sheets and drawers slide in from an edge; overlays fade";
const zoomAnimation = /^zoom-(?:in|out)(?:-|$)/;
const slideAnimation = /^slide-(?:in|out)-(?:from|to)-/;
const edgeFile = /(^|[\\/])(?:sheet|drawer)(?=[-./\\]|$)/;
export const shiftMessage = "changes size on hover, press, focus or state; feedback is color only";
const cssShifts: [RegExp, string][] = [
  [cssMovement, message],
  [cssStandalone, message],
  [cssWeight, shiftMessage],
];

function scanClassToken(file: string, line: number, token: string): Finding[] {
  if (!token.includes(":")) return [];
  const { utility, variants } = splitToken(token);
  if (variants.length === 0) return [];
  const bare = utility.replace(/^!/, "").replace(/!$/, "");
  const interactive = variants.some((v) => interaction.test(v));
  const stateful = variants.some((v) => interactive || stateVariant.test(v) || dataVariant.test(v));
  const out: Finding[] = [];
  if (movement.test(utility) && interactive) out.push({ rule: "motion", file, line, message, snippet: utility });
  if ((weight.test(bare) && stateful) || (boxes.some((re) => re.test(bare)) && interactive))
    out.push({ rule: "motion", file, line, message: shiftMessage, snippet: token });
  return out;
}

function utilities(file: string, source: string): Finding[] {
  if ((/\.tsx?$/.test(file) && !file.endsWith(".tsx")) || !source.includes(":")) return [];
  const found: Finding[] = [];
  for (const list of classLists(source)) {
    for (const part of list.parts) {
      const line = lineAt(source, part.at);
      for (const token of part.text.split(/\s+/)) found.push(...scanClassToken(file, line, token));
    }
  }
  return found;
}

function cssHits(file: string, source: string, start: number, declarations: string): Finding[] {
  const found: Finding[] = [];
  for (const [pattern, msg] of cssShifts) {
    const hit = declarations.match(pattern);
    if (!hit) continue;
    found.push({ rule: "motion", file, line: lineAt(source, start), message: msg, snippet: hit[0].trim() });
  }
  return found;
}

function scanCssBlock(file: string, source: string, text: string, offset: number): Finding[] {
  const found: Finding[] = [];
  const stack: { interactive: boolean; start: number }[] = [];
  let headerStart = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "{") {
      const sel = text.slice(headerStart, i).replace(notInteractionPseudo, "");
      const parentInteractive = stack.at(-1)?.interactive ?? false;
      stack.push({ interactive: parentInteractive || interactionPseudo.test(sel), start: i + 1 });
      headerStart = i + 1;
    } else if (ch === "}") {
      const block = stack.pop();
      if (block?.interactive) {
        const body = text.slice(Math.max(block.start, headerStart), i);
        found.push(...cssHits(file, source, offset + Math.max(block.start, headerStart), body));
      }
      headerStart = i + 1;
    } else if (ch === ";" && stack.at(-1)?.interactive) {
      const stmt = text.slice(headerStart, i + 1);
      found.push(...cssHits(file, source, offset + headerStart, stmt));
      headerStart = i + 1;
    }
  }
  return found;
}

function css(file: string, source: string): Finding[] {
  if (/\.tsx?$/.test(file)) return [];
  if (!file.endsWith(".css") && !source.includes("<style") && !source.includes("<STYLE")) return [];
  const regions: [number, number][] = file.endsWith(".css")
    ? [[0, source.length]]
    : [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m): [number, number] => [
        (m.index ?? 0) + m[0].indexOf(m[1] ?? ""),
        (m.index ?? 0) + m[0].length,
      ]);
  return regions.flatMap(([start, end]) => scanCssBlock(file, source, source.slice(start, end), start));
}

function animations(file: string, source: string): Finding[] {
  if (!source.includes("zoom-") && !source.includes("slide-")) return [];
  const found: Finding[] = [];
  source.split("\n").forEach((line, i) => {
    for (const token of line.split(/[\s"'`{}(),]+/)) {
      const bare = splitToken(token).utility.replace(/^!/, "").replace(/!$/, "");
      if (zoomAnimation.test(bare))
        found.push({ rule: "motion", file, line: i + 1, message: zoomMessage, snippet: token });
      else if (slideAnimation.test(bare) && !edgeFile.test(file))
        found.push({ rule: "motion", file, line: i + 1, message: slideMessage, snippet: token });
    }
  });
  return found;
}

export const motion = (file: string, source: string): Finding[] => {
  const clean = blankComments(file, source);
  return [...utilities(file, clean), ...css(file, clean), ...animations(file, clean)];
};
