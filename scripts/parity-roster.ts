import schema from "../packages/brand-roster/pieces.schema.json";
import familiesSchema from "../packages/brand-roster/families.schema.json";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const NOT_YET = "not yet";
const ALLOWED_KEYS = new Set([
  "name",
  "group",
  "job",
  "visual",
  "sharedJobReason",
  "astro",
  "svelteFile",
  "svelteItem",
  "astroItem",
  "pending",
  "astroFile",
  "decision",
  "pattern",
  "props",
  "role",
  "family",
  "docs",
  "replacedBy",
]);
const RE_ANCHOR = /^[a-z0-9][a-z0-9-]*$/;
const RE_SVELTE = /^(blocks|components|docs|styles|templates|tweakers|ui)\/[\w/.-]+\.svelte$/;
const RE_ASTRO = /^(blocks|components|starwind)\/[\w/-]+\.astro$/;
const RE_PROPS = /^[A-Z][A-Za-z0-9]*Props$/;

export type Group = "brand" | "site" | "content" | "app";
export type Piece = {
  name: string;
  group: Group;
  job: string;
  visual: string;
  sharedJobReason?: string;
  astro: string;
  svelteFile: string;
  svelteItem: string;
  astroItem: string;
  astroFile?: string;
  pending?: "svelte" | "astro";
  decision?: string;
  pattern?: true;
  props?: string;
  role?: string;
  family?: string;
  docs?: string;
  replacedBy?: string;
};

const familyDef = familiesSchema.$defs.family;
const RE_FAMILY_ID = new RegExp(familyDef.properties.family.pattern);
const RE_PRIMITIVE = new RegExp(familyDef.properties.primitive.pattern);
const RE_FAMILY_DOCS = new RegExp(familyDef.properties.docs.pattern);
const FAMILY_KEYS = new Set(Object.keys(familyDef.properties));
const isStr = (v: unknown): v is string => typeof v === "string";
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);
const isStrMap = (v: unknown): v is Record<string, string> => isRecord(v) && Object.values(v).every(isStr);
const hasOnlyKeys = (v: Record<string, unknown>, keys: string[]): boolean =>
  Object.keys(v).every((k) => keys.includes(k));
const isDriver = (v: unknown): boolean =>
  isRecord(v) && hasOnlyKeys(v, ["aria", "use", "slot"]) && isStr(v.aria) && isStr(v.use) && opt(v.slot, isStr);
const isRecipe = (v: unknown): boolean =>
  isRecord(v) && hasOnlyKeys(v, ["need", "compose"]) && isStr(v.need) && isStr(v.compose);

function familyIdentityValid(raw: Record<string, unknown>): boolean {
  const { family, primitive, docs } = raw;
  return (
    isStr(family) &&
    RE_FAMILY_ID.test(family) &&
    isStr(primitive) &&
    RE_PRIMITIVE.test(primitive) &&
    isStr(docs) &&
    RE_FAMILY_DOCS.test(docs)
  );
}

function familyFieldsValid(raw: Record<string, unknown>): boolean {
  const { parts, props, variants, drivers, recipes, replaces, replacedBy, invariants, doNot, classes } = raw;
  return (
    familyIdentityValid(raw) &&
    opt(parts, isStrArr) &&
    opt(props, isStr) &&
    opt(variants, isStrMap) &&
    opt(drivers, (v): v is Record<string, unknown> => isRecord(v) && Object.values(v).every(isDriver)) &&
    opt(recipes, (v): v is unknown[] => Array.isArray(v) && v.every(isRecipe)) &&
    opt(replaces, isStrArr) &&
    opt(replacedBy, isStrMap) &&
    opt(invariants, isStrArr) &&
    opt(doNot, isStrArr) &&
    opt(classes, isStr)
  );
}

function validateFamily(raw: unknown, index: number, problems: string[]): string | null {
  if (!isRecord(raw)) {
    problems.push(`families[${index}]: must be an object`);
    return null;
  }
  const label = isStr(raw.family) ? raw.family : `families[${index}]`;
  for (const key of Object.keys(raw)) if (!FAMILY_KEYS.has(key)) problems.push(`${label}: unknown key ${key}`);
  if (!familyFieldsValid(raw) || !isStr(raw.family)) {
    problems.push(`${label}: invalid family fields; see families.schema.json`);
    return null;
  }
  return raw.family;
}

export function checkFamilies(path: string, problems: string[]): Set<string> {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!isRecord(parsed) || !Array.isArray(parsed.families) || parsed.families.length === 0) {
    problems.push("families.json: missing non-empty families array");
    return new Set();
  }
  for (const key of Object.keys(parsed))
    if (!(key in familiesSchema.properties)) problems.push(`families.json: unknown top-level key ${key}`);
  const ids = parsed.families
    .map((raw, i) => validateFamily(raw, i, problems))
    .filter((id): id is string => id !== null);
  const roster = new Set(ids);
  if (roster.size !== ids.length) problems.push("families.json: duplicate family ids");
  for (const id of familyIds)
    if (!roster.has(id))
      problems.push(`pieces.schema.json family enum lists "${id}", but families.json has no such family`);
  for (const id of roster)
    if (!familyIds.has(id))
      problems.push(`families.json: family "${id}" is missing from the pieces.schema.json family enum`);
  return roster;
}

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
export const isNonEmpty = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const isGroup = (v: unknown): v is Group => v === "brand" || v === "site" || v === "content" || v === "app";
const matchOrNotYet = (v: unknown, re: RegExp): v is string => typeof v === "string" && (v === NOT_YET || re.test(v));
const isPending = (v: unknown): v is "svelte" | "astro" => v === "svelte" || v === "astro";
const isProps = (v: unknown): v is string => typeof v === "string" && RE_PROPS.test(v);
const opt = <T>(v: unknown, guard: (x: unknown) => x is T): v is T | undefined => v === undefined || guard(v);
const isTrue = (v: unknown): v is true => v === true;
const isRole = (v: unknown): v is string => typeof v === "string" && roleIds.has(v);
const isFamilyId = (v: unknown): v is string => typeof v === "string" && familyIds.has(v);
const isDocs = (v: unknown): v is string => typeof v === "string" && RE_DOCS.test(v);

function parseOptionalFields(
  raw: Record<string, unknown>,
  label: string,
  problems: string[],
): Pick<
  Piece,
  "astroFile" | "pending" | "decision" | "pattern" | "props" | "role" | "family" | "docs" | "replacedBy"
> | null {
  const { astroFile, pending, decision, pattern, props, role, family, docs, replacedBy } = raw;
  const ok =
    opt(astroFile, (v): v is string => matchOrNotYet(v, RE_ASTRO)) &&
    opt(pending, isPending) &&
    opt(decision, isNonEmpty) &&
    opt(pattern, isTrue) &&
    opt(props, isProps) &&
    opt(role, isRole) &&
    opt(family, isFamilyId) &&
    opt(docs, isDocs) &&
    opt(replacedBy, isNonEmpty);
  if (!ok) {
    problems.push(`${label}: invalid optional piece fields`);
    return null;
  }
  if (role === "deprecated" && replacedBy === undefined) {
    problems.push(`${label}: role "deprecated" requires replacedBy`);
    return null;
  }
  return { astroFile, pending, decision, pattern, props, role, family, docs, replacedBy };
}

function isPendingSvelteValid(piece: Piece): boolean {
  if (piece.pending !== "svelte") return true;
  return (
    piece.svelteFile === NOT_YET &&
    piece.svelteItem === NOT_YET &&
    piece.astroFile !== undefined &&
    RE_ASTRO.test(piece.astroFile)
  );
}

function parseRequiredFields(
  raw: Record<string, unknown>,
): Omit<
  Piece,
  "job" | "visual" | "sharedJobReason" | "astroFile" | "pending" | "decision" | "pattern" | "props"
> | null {
  const { name, group, astro, svelteFile, svelteItem, astroItem } = raw;
  if (!isNonEmpty(name) || !isGroup(group)) return null;
  if (!matchOrNotYet(astro, RE_ANCHOR) || !matchOrNotYet(svelteFile, RE_SVELTE)) return null;
  if (!matchOrNotYet(svelteItem, RE_ANCHOR) || !matchOrNotYet(astroItem, RE_ANCHOR)) return null;
  return { name, group, astro, svelteFile, svelteItem, astroItem };
}

const {
  job: jobSchema,
  visual: visualSchema,
  role: roleSchema,
  family: familySchema,
  docs: docsSchema,
} = schema.$defs.piece.properties;
const roleIds = new Set<string>(roleSchema.enum);
const familyIds = new Set<string>(familySchema.enum);
const RE_DOCS = new RegExp(docsSchema.pattern);
const jobs = new Set(jobSchema.enum);
const singleLine = (v: unknown): v is string => isNonEmpty(v) && v === v.trim() && !/[\r\n\u2028\u2029]/.test(v);

function parseCatalogFields(raw: Record<string, unknown>, label: string, problems: string[]) {
  const { job, visual, sharedJobReason } = raw;
  if (!isNonEmpty(job) || !jobs.has(job)) {
    problems.push(`${label}: job must be a member of the pieces.schema.json enum`);
    return null;
  }
  if (!singleLine(visual) || [...visual].length > visualSchema.maxLength) {
    problems.push(`${label}: visual must be one trimmed line of 1–${visualSchema.maxLength} characters`);
    return null;
  }
  if (!opt(sharedJobReason, singleLine)) {
    problems.push(`${label}: sharedJobReason must be one nonblank, trimmed line`);
    return null;
  }
  return { job, visual, sharedJobReason };
}

function checkSharedJobs(pieces: Piece[], problems: string[]): void {
  const byJob = new Map<string, Piece[]>();
  for (const piece of pieces) {
    const group = byJob.get(piece.job) ?? [];
    group.push(piece);
    byJob.set(piece.job, group);
  }
  for (const [job, members] of byJob) {
    if (members.length < 2) continue;
    const missing = members.filter((piece) => !piece.sharedJobReason);
    if (missing.length === 0) continue;
    const names = members.map((piece) => piece.name).join(", ");
    problems.push(`Shared job "${job}" (${names}): add sharedJobReason for ${missing.map((p) => p.name).join(", ")}`);
  }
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
  const catalog = parseCatalogFields(raw, label, problems);
  if (catalog === null) return null;
  const piece: Piece = { ...req, ...optional, ...catalog };
  if (piece.role === undefined) {
    problems.push(`${label}: role is required`);
    return null;
  }
  if (piece.role !== "internal" && piece.docs === undefined) {
    problems.push(`${label}: docs is required unless role is "internal"`);
    return null;
  }
  if (!isPendingSvelteValid(piece)) {
    problems.push(`${label}: pending "svelte" requires astroFile and "not yet" for every Svelte field`);
    return null;
  }
  return piece;
}

export function loadRoster(path: string, problems: string[]): Piece[] {
  checkFamilies(join(dirname(path), "families.json"), problems);
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!isRecord(parsed) || !Array.isArray(parsed.pieces) || parsed.pieces.length === 0) {
    problems.push("pieces.json: missing non-empty pieces array");
    return [];
  }
  const pieces = parsed.pieces.map((raw, i) => parsePiece(raw, i, problems)).filter((p): p is Piece => p !== null);
  checkSharedJobs(pieces, problems);
  return pieces;
}
