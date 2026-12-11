import { readFileSync } from "node:fs";

export const NOT_YET = "not yet";
const ALLOWED_KEYS = new Set([
  "name",
  "group",
  "svelte",
  "astro",
  "svelteFile",
  "svelteItem",
  "astroItem",
  "pending",
  "astroFile",
  "decision",
  "pattern",
  "props",
]);
const RE_STORY = /^[a-z0-9][a-z0-9-]*--[a-z0-9][a-z0-9-]*$/;
const RE_ANCHOR = /^[a-z0-9][a-z0-9-]*$/;
const RE_SVELTE = /^(blocks|components|docs|styles|templates|tweakers|ui)\/[\w/.-]+\.svelte$/;
const RE_ASTRO = /^(blocks|components|starwind)\/[\w/-]+\.astro$/;
const RE_PROPS = /^[A-Z][A-Za-z0-9]*Props$/;

export type Group = "brand" | "site" | "content" | "app";
export type Piece = {
  name: string;
  group: Group;
  svelte: string | null;
  astro: string;
  svelteFile: string;
  svelteItem: string;
  astroItem: string;
  astroFile?: string;
  pending?: "svelte" | "astro";
  decision?: string;
  pattern?: true;
  props?: string;
};

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
export const isNonEmpty = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const isGroup = (v: unknown): v is Group => v === "brand" || v === "site" || v === "content" || v === "app";
const matchOrNotYet = (v: unknown, re: RegExp): v is string => typeof v === "string" && (v === NOT_YET || re.test(v));
const isPending = (v: unknown): v is "svelte" | "astro" => v === "svelte" || v === "astro";
const isProps = (v: unknown): v is string => typeof v === "string" && RE_PROPS.test(v);
const opt = <T>(v: unknown, guard: (x: unknown) => x is T): v is T | undefined => v === undefined || guard(v);
const isTrue = (v: unknown): v is true => v === true;
const isSvelteStory = (v: unknown): v is string | null => v === null || matchOrNotYet(v, RE_STORY);

function parseOptionalFields(
  raw: Record<string, unknown>,
  label: string,
  problems: string[],
): Pick<Piece, "astroFile" | "pending" | "decision" | "pattern" | "props"> | null {
  const { astroFile, pending, decision, pattern, props } = raw;
  const ok =
    opt(astroFile, (v): v is string => matchOrNotYet(v, RE_ASTRO)) &&
    opt(pending, isPending) &&
    opt(decision, isNonEmpty) &&
    opt(pattern, isTrue) &&
    opt(props, isProps);
  if (!ok) {
    problems.push(`${label}: invalid optional piece fields`);
    return null;
  }
  return { astroFile, pending, decision, pattern, props };
}

function isPendingSvelteValid(piece: Piece): boolean {
  if (piece.pending !== "svelte") return true;
  return (
    piece.svelte === NOT_YET &&
    piece.svelteFile === NOT_YET &&
    piece.svelteItem === NOT_YET &&
    piece.astroFile !== undefined &&
    RE_ASTRO.test(piece.astroFile)
  );
}

function parseRequiredFields(
  raw: Record<string, unknown>,
): Omit<Piece, "astroFile" | "pending" | "decision" | "pattern" | "props"> | null {
  const { name, group, svelte, astro, svelteFile, svelteItem, astroItem } = raw;
  if (!isNonEmpty(name) || !isGroup(group) || !isSvelteStory(svelte)) return null;
  if (!matchOrNotYet(astro, RE_ANCHOR) || !matchOrNotYet(svelteFile, RE_SVELTE)) return null;
  if (!matchOrNotYet(svelteItem, RE_ANCHOR) || !matchOrNotYet(astroItem, RE_ANCHOR)) return null;
  return { name, group, svelte, astro, svelteFile, svelteItem, astroItem };
}

function parsePiece(raw: unknown, index: number, problems: string[]): Piece | null {
  if (!isRecord(raw)) {
    problems.push(`pieces[${index}]: must be an object`);
    return null;
  }
  const label = isNonEmpty(raw.name) ? raw.name : `pieces[${index}]`;
  for (const key of Object.keys(raw)) if (!ALLOWED_KEYS.has(key)) problems.push(`${label}: unknown key ${key}`);
  const req = parseRequiredFields(raw);
  if (req === null) {
    problems.push(`${label}: invalid required piece fields`);
    return null;
  }
  const optional = parseOptionalFields(raw, label, problems);
  if (optional === null) return null;
  const piece: Piece = { ...req, ...optional };
  if (!isPendingSvelteValid(piece)) {
    problems.push(`${label}: pending "svelte" requires astroFile and "not yet" for every Svelte field`);
    return null;
  }
  return piece;
}

export function loadRoster(path: string, problems: string[]): Piece[] {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!isRecord(parsed) || !Array.isArray(parsed.pieces) || parsed.pieces.length === 0) {
    problems.push("pieces.json: missing non-empty pieces array");
    return [];
  }
  return parsed.pieces.map((raw, i) => parsePiece(raw, i, problems)).filter((p): p is Piece => p !== null);
}
