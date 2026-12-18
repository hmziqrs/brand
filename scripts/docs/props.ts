import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import type { PropsRow, PropsTable } from "../../packages/brand-roster/docs.ts";

export type PropsExtract = { table: PropsTable; missing: string[] };
export type ModuleExports = { checker: ts.TypeChecker; exported: Map<string, ts.Symbol> };

const UNDEFINED_SUFFIX = / \| undefined$/;
const NESTED_OPTIONAL_UNDEFINED = /(\?:\s*[^;,}\n()]+?)\s*\|\s*undefined(?=\s*[;,}\n)]|$)/g;
const SVELTE_IMPORT_PREFIX = /import\("svelte"\)\./g;
const PASCAL_REF = /\b[A-Z][A-Za-z0-9_]*\b/g;
const SCRIPT_BLOCK = /<script\b[^>]*>([\s\S]*?)<\/script>/g;
const WRAPPER_TYPES = new Set(["WithElementRef", "WithoutChildren", "WithoutChild", "WithoutChildrenOrChild"]);
const SKIPPED_UI_PROPS = new Set(["ref", "children", "data-slot"]);
const MAX_DEFAULT_LEN = 24;
const MAX_UNION_LITERALS = 10;
const SHORT_UNION_KEEP = 8;
const MAX_TYPE_DEPTH = 2;
const SKIPPED_TYPE_GLOBALS = new Set([
  "Array",
  "Date",
  "DateValue",
  "Error",
  "Event",
  "Exclude",
  "Extract",
  "File",
  "FileList",
  "FocusEvent",
  "HTMLElement",
  "HTMLDivElement",
  "KeyboardEvent",
  "Map",
  "MouseEvent",
  "Omit",
  "Partial",
  "Pick",
  "PointerEvent",
  "Promise",
  "Readonly",
  "Record",
  "RegExp",
  "Set",
  "Snippet",
  "SubmitEvent",
  "SVGElement",
  "URL",
  "Component",
]);
const INHERITED_PROP_TYPES: Readonly<Record<string, string>> = {
  href: "string",
  disabled: "boolean",
  dir: '"ltr" | "rtl" | "auto"',
  "aria-label": "string",
  "aria-labelledby": "string",
  className: "string",
  onkeydown: "(e: KeyboardEvent) => void",
  onsubmit: "(e: SubmitEvent) => void",
  onreset: "(e: Event) => void",
};

function cleanTypeText(text: string): string {
  let out = text
    .replace(SVELTE_IMPORT_PREFIX, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\|\s*/, "");
  for (let i = 0; i < 3; i++) {
    const next = out.replace(NESTED_OPTIONAL_UNDEFINED, "$1");
    if (next === out) break;
    out = next;
  }
  return out;
}

function shortenLiteralUnion(text: string): string {
  if (!text.includes(" | ") || text.includes("{") || text.includes("=>")) return text;
  const parts = text.split(" | ").map((part) => part.trim());
  if (parts.length <= MAX_UNION_LITERALS) return text;
  if (!parts.every((part) => /^"(?:[^"\\]|\\.)*"$|^'(?:[^'\\]|\\.)*'$|^-?\d+$/.test(part))) return text;
  return `${parts.slice(0, SHORT_UNION_KEEP).join(" | ")} | ... (+${parts.length - SHORT_UNION_KEEP})`;
}

export function createModuleExports(file: string): ModuleExports {
  const program = ts.createProgram([file], {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    allowImportingTsExtensions: true,
    skipLibCheck: true,
  });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(file);
  const moduleSymbol = source ? checker.getSymbolAtLocation(source) : undefined;
  const exported = new Map((moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []).map((s) => [s.name, s]));
  return { checker, exported };
}

function rowsForSymbol(checker: ts.TypeChecker, exportSymbol: ts.Symbol): PropsRow[] {
  const symbol = exportSymbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exportSymbol) : exportSymbol;
  const type = checker.getDeclaredTypeOfSymbol(symbol);
  return type.getProperties().map((prop): PropsRow => rowFor(checker, prop));
}

export function propsTable(typeNames: readonly string[], file: string, moduleExports?: ModuleExports): PropsExtract {
  const { checker, exported } = moduleExports ?? createModuleExports(file);
  const table: PropsTable = {};
  const missing: string[] = [];
  for (const name of [...new Set(typeNames)].sort()) {
    const exportSymbol = exported.get(name);
    if (!exportSymbol) {
      missing.push(name);
      continue;
    }
    table[name] = rowsForSymbol(checker, exportSymbol);
  }
  return { table, missing };
}

function rowFor(checker: ts.TypeChecker, prop: ts.Symbol): PropsRow {
  const type = checker.getTypeOfSymbol(prop);
  const optional = (prop.flags & ts.SymbolFlags.Optional) !== 0;
  const raw = checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation);
  const text = cleanTypeText(optional ? raw.replace(UNDEFINED_SUFFIX, "") : raw);
  return {
    name: prop.getName(),
    type: text,
    optional,
  };
}

function collectTypeNodeSymbols(
  node: ts.TypeNode | undefined,
  checker: ts.TypeChecker,
  out: Map<string, ts.Symbol>,
): void {
  if (!node) return;
  if (ts.isTypeReferenceNode(node)) {
    const sym = checker.getSymbolAtLocation(node.typeName);
    const name = ts.isIdentifier(node.typeName) ? node.typeName.text : undefined;
    if (sym && name && !out.has(name)) out.set(name, sym);
    if (node.typeArguments) {
      for (const arg of node.typeArguments) collectTypeNodeSymbols(arg, checker, out);
    }
    return;
  }
  ts.forEachChild(node, (child) => {
    if (ts.isTypeNode(child)) collectTypeNodeSymbols(child, checker, out);
  });
}

function recordTypeSymbol(sym: ts.Symbol | undefined, out: Map<string, ts.Symbol>): void {
  if (!sym || sym.name === "__type" || sym.name === "__object") return;
  if (!out.has(sym.name)) out.set(sym.name, sym);
}

function collectTypeSymbols(
  type: ts.Type,
  checker: ts.TypeChecker,
  out: Map<string, ts.Symbol>,
  visited: Set<ts.Type>,
): void {
  if (visited.has(type) || visited.size > 5000) return;
  visited.add(type);
  recordTypeSymbol(type.aliasSymbol, out);
  recordTypeSymbol(type.symbol, out);
  const children: ts.Type[] = [
    ...(type.aliasTypeArguments ?? []),
    ...(type.isUnionOrIntersection() ? type.types : []),
    ...((type as ts.TypeReference).typeArguments ?? []),
  ];
  const numIndex = checker.getIndexTypeOfType(type, ts.IndexKind.Number);
  if (numIndex) children.push(numIndex);
  for (const child of children) collectTypeSymbols(child, checker, out, visited);
}

function isLocalDeclaration(sym: ts.Symbol): boolean {
  const decl = sym.declarations?.[0];
  if (!decl) return false;
  return !decl.getSourceFile().fileName.includes("/node_modules/");
}

function formatSymbolDecl(checker: ts.TypeChecker, exportSymbol: ts.Symbol): string | undefined {
  const sym = exportSymbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exportSymbol) : exportSymbol;
  if (!isLocalDeclaration(sym)) return undefined;
  const decl = sym.declarations?.[0];
  if (decl && ts.isTypeAliasDeclaration(decl)) {
    return shortenLiteralUnion(cleanTypeText(decl.type.getText(decl.getSourceFile())));
  }
  if (decl && ts.isInterfaceDeclaration(decl)) {
    const sf = decl.getSourceFile();
    const parts = decl.members.map((member) => cleanTypeText(member.getText(sf).replace(/;$/, "")));
    return parts.length > 0 ? `{ ${parts.join("; ")} }` : undefined;
  }
  if ((sym.flags & (ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Interface)) === 0) return undefined;
  const raw = checker.typeToString(
    checker.getDeclaredTypeOfSymbol(sym),
    undefined,
    ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias,
  );
  return shortenLiteralUnion(cleanTypeText(raw));
}

function collectRefSymbols(table: PropsTable, moduleExports: ModuleExports): Map<string, ts.Symbol> {
  const { checker, exported } = moduleExports;
  const symbols = new Map<string, ts.Symbol>(exported);
  const visited = new Set<ts.Type>();
  for (const name of Object.keys(table)) {
    const sym = exported.get(name);
    if (!sym) continue;
    const aliased = sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
    const declared = checker.getDeclaredTypeOfSymbol(aliased);
    for (const prop of declared.getProperties()) {
      const decl = prop.declarations?.[0];
      if (decl && ts.isPropertySignature(decl)) collectTypeNodeSymbols(decl.type, checker, symbols);
      collectTypeSymbols(checker.getTypeOfSymbol(prop), checker, symbols, visited);
    }
  }
  return symbols;
}

function collectRefs(text: string, skip: ReadonlySet<string>): string[] {
  const refs: string[] = [];
  for (const match of text.matchAll(PASCAL_REF)) {
    const name = match[0];
    if (!skip.has(name) && !SKIPPED_TYPE_GLOBALS.has(name)) refs.push(name);
  }
  return refs;
}

function seedRefQueue(
  table: PropsTable,
  componentProps: PropsTable,
  skip: ReadonlySet<string>,
  seen: Set<string>,
): { name: string; depth: number }[] {
  const queue: { name: string; depth: number }[] = [];
  const allRows = [...Object.values(table), ...Object.values(componentProps)].flat();
  for (const row of allRows) {
    for (const name of collectRefs(row.type, skip)) {
      if (seen.has(name)) continue;
      seen.add(name);
      queue.push({ name, depth: 1 });
    }
  }
  return queue;
}

export function referencedTypes(
  table: PropsTable,
  componentProps: PropsTable,
  moduleExports: ModuleExports,
): Record<string, string> {
  const { checker } = moduleExports;
  const symbols = collectRefSymbols(table, moduleExports);
  const skip = new Set(Object.keys(table));
  const out: Record<string, string> = {};
  const seen = new Set<string>();
  const queue = seedRefQueue(table, componentProps, skip, seen);
  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    if (!item) continue;
    const sym = symbols.get(item.name);
    if (!sym) continue;
    const text = formatSymbolDecl(checker, sym);
    if (!text || text === item.name || text.length > 520) continue;
    out[item.name] = text;
    if (item.depth >= MAX_TYPE_DEPTH) continue;
    for (const nested of collectRefs(text, skip)) {
      if (seen.has(nested)) continue;
      seen.add(nested);
      queue.push({ name: nested, depth: item.depth + 1 });
    }
  }
  return out;
}

function variantKeyUnion(variantProp: ts.ObjectLiteralElementLike, sf: ts.SourceFile): [string, string] | undefined {
  if (!ts.isPropertyAssignment(variantProp) || !ts.isObjectLiteralExpression(variantProp.initializer)) return undefined;
  const keys = variantProp.initializer.properties
    .map((entry) => {
      if (!ts.isPropertyAssignment(entry) && !ts.isShorthandPropertyAssignment(entry)) return undefined;
      return ts.isStringLiteral(entry.name) ? entry.name.text : entry.name.getText(sf);
    })
    .filter((key): key is string => key !== undefined);
  return keys.length > 0 ? [variantProp.name.getText(sf), keys.map((k) => JSON.stringify(k)).join(" | ")] : undefined;
}

function collectTvVariants(node: ts.VariableDeclaration, sf: ts.SourceFile): [string, Map<string, string>] | undefined {
  if (!ts.isIdentifier(node.name) || !node.initializer || !ts.isCallExpression(node.initializer)) return undefined;
  const callee = node.initializer.expression;
  const firstArg = node.initializer.arguments[0];
  if (!ts.isIdentifier(callee) || callee.text !== "tv" || !firstArg || !ts.isObjectLiteralExpression(firstArg))
    return undefined;
  const variantsProp = firstArg.properties.find(
    (prop): prop is ts.PropertyAssignment =>
      ts.isPropertyAssignment(prop) &&
      ts.isIdentifier(prop.name) &&
      prop.name.text === "variants" &&
      ts.isObjectLiteralExpression(prop.initializer),
  );
  if (!variantsProp || !ts.isObjectLiteralExpression(variantsProp.initializer)) return undefined;
  const entries = variantsProp.initializer.properties
    .map((entry) => variantKeyUnion(entry, sf))
    .filter((entry): entry is [string, string] => entry !== undefined);
  return entries.length > 0 ? [node.name.text, new Map(entries)] : undefined;
}

function literalKeys(node: ts.TypeNode | undefined): Set<string> {
  const keys = new Set<string>();
  if (!node) return keys;
  if (ts.isLiteralTypeNode(node) && ts.isStringLiteral(node.literal)) keys.add(node.literal.text);
  else if (ts.isUnionTypeNode(node)) {
    for (const member of node.types) for (const key of literalKeys(member)) keys.add(key);
  }
  return keys;
}

function inferFromInit(
  init: ts.Expression | undefined,
  sf: ts.SourceFile,
): { type?: string; optional: boolean; default?: string } {
  if (!init) return { optional: false };
  if (ts.isCallExpression(init) && init.expression.getText(sf) === "$bindable") {
    const arg = init.arguments[0];
    return arg ? { ...inferFromInit(arg, sf), optional: true } : { optional: true };
  }
  if (init.kind === ts.SyntaxKind.TrueKeyword) return { type: "boolean", optional: true, default: "true" };
  if (init.kind === ts.SyntaxKind.FalseKeyword) return { type: "boolean", optional: true, default: "false" };
  if (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) {
    const val = init.text.length <= MAX_DEFAULT_LEN ? JSON.stringify(init.text) : undefined;
    return val ? { type: "string", optional: true, default: val } : { type: "string", optional: true };
  }
  if (ts.isNumericLiteral(init)) return { type: "number", optional: true, default: init.text };
  if (ts.isArrayLiteralExpression(init)) return { type: "unknown[]", optional: true };
  if (ts.isObjectLiteralExpression(init)) return { type: "Record<string, unknown>", optional: true };
  if (ts.isArrowFunction(init)) return { type: "() => void", optional: true };
  return { optional: true };
}

type PropTypeEntry = { type: string; optional: boolean };
type PropTypeMap = Map<string, PropTypeEntry>;
type SvelteScriptContext = {
  sf: ts.SourceFile;
  tvVariants: ReadonlyMap<string, ReadonlyMap<string, string>>;
  localTypes: ReadonlyMap<string, ts.TypeNode>;
  coreExports: ReadonlyMap<string, ReadonlyMap<string, PropsRow>>;
};

function variantLookup(node: ts.IndexedAccessTypeNode, ctx: SvelteScriptContext): string | undefined {
  const obj = node.objectType;
  if (!ts.isTypeReferenceNode(obj) || !ts.isIdentifier(obj.typeName) || obj.typeName.text !== "VariantProps")
    return undefined;
  const arg = obj.typeArguments?.[0];
  if (!arg || !ts.isTypeQueryNode(arg) || !ts.isIdentifier(arg.exprName)) return undefined;
  if (!ts.isLiteralTypeNode(node.indexType) || !ts.isStringLiteral(node.indexType.literal)) return undefined;
  return ctx.tvVariants.get(arg.exprName.text)?.get(node.indexType.literal.text);
}

function resolveTypeText(node: ts.TypeNode, ctx: SvelteScriptContext): string {
  if (ts.isIndexedAccessTypeNode(node)) {
    const resolved = variantLookup(node, ctx);
    if (resolved) return resolved;
  }
  if (ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName)) {
    const local = ctx.localTypes.get(node.typeName.text);
    if (local && (ts.isIndexedAccessTypeNode(local) || ts.isUnionTypeNode(local) || ts.isLiteralTypeNode(local)))
      return resolveTypeText(local, ctx);
  }
  return node.getText(ctx.sf).replace(/\s+/g, " ").trim();
}

function mergePropEntry(out: PropTypeMap, propName: string, entry: PropTypeEntry): void {
  const prev = out.get(propName);
  if (!prev) {
    out.set(propName, entry);
    return;
  }
  if (prev.type !== entry.type && !prev.type.includes(entry.type)) {
    out.set(propName, { type: `${prev.type} | ${entry.type}`, optional: prev.optional || entry.optional });
  }
}

function extractTypeLiteralProps(node: ts.TypeLiteralNode, out: PropTypeMap, ctx: SvelteScriptContext): void {
  for (const member of node.members) {
    if (!ts.isPropertySignature(member) || !member.type) continue;
    const propName = ts.isStringLiteral(member.name) ? member.name.text : member.name.getText(ctx.sf);
    mergePropEntry(out, propName, {
      type: resolveTypeText(member.type, ctx),
      optional: member.questionToken !== undefined,
    });
  }
}

function extractUtilityTypeRef(
  name: string,
  node: ts.TypeReferenceNode,
  out: PropTypeMap,
  ctx: SvelteScriptContext,
  seen: Set<string>,
): boolean {
  const firstArg = node.typeArguments?.[0];
  if (!firstArg) return false;
  if (WRAPPER_TYPES.has(name)) {
    extractPropMap(firstArg, out, ctx, seen);
    return true;
  }
  if (name === "Omit") {
    const inner: PropTypeMap = new Map();
    extractPropMap(firstArg, inner, ctx, seen);
    const omitted = literalKeys(node.typeArguments?.[1]);
    for (const [key, val] of inner) {
      if (!omitted.has(key) && !out.has(key)) out.set(key, val);
    }
    return true;
  }
  if (name === "Partial") {
    const inner: PropTypeMap = new Map();
    extractPropMap(firstArg, inner, ctx, seen);
    for (const [key, val] of inner) out.set(key, { type: val.type, optional: true });
    return true;
  }
  return false;
}

function extractTypeRefProps(
  node: ts.TypeReferenceNode,
  out: PropTypeMap,
  ctx: SvelteScriptContext,
  seen: Set<string>,
): void {
  if (!ts.isIdentifier(node.typeName)) return;
  const name = node.typeName.text;
  if (extractUtilityTypeRef(name, node, out, ctx, seen)) return;
  if (seen.has(name)) return;
  seen.add(name);
  const core = ctx.coreExports.get(name);
  if (core) for (const [key, val] of core) out.set(key, { type: val.type, optional: val.optional });
  const local = ctx.localTypes.get(name);
  if (local) extractPropMap(local, out, ctx, seen);
}

function extractPropMap(
  node: ts.TypeNode | undefined,
  out: PropTypeMap,
  ctx: SvelteScriptContext,
  seen = new Set<string>(),
): void {
  if (!node) return;
  if (ts.isParenthesizedTypeNode(node)) {
    extractPropMap(node.type, out, ctx, seen);
    return;
  }
  if (ts.isIntersectionTypeNode(node) || ts.isUnionTypeNode(node)) {
    for (const member of node.types) extractPropMap(member, out, ctx, seen);
    return;
  }
  if (ts.isTypeLiteralNode(node)) {
    extractTypeLiteralProps(node, out, ctx);
    return;
  }
  if (ts.isTypeReferenceNode(node)) extractTypeRefProps(node, out, ctx, seen);
}

function bindingPropRow(
  element: ts.BindingElement,
  typeMap: ReadonlyMap<string, PropTypeEntry>,
  sf: ts.SourceFile,
): PropsRow | undefined {
  if (element.dotDotDotToken) return undefined;
  const propName = element.propertyName
    ? ts.isStringLiteral(element.propertyName)
      ? element.propertyName.text
      : element.propertyName.getText(sf)
    : element.name.getText(sf);
  if (SKIPPED_UI_PROPS.has(propName)) return undefined;
  const typed = typeMap.get(propName);
  const inferred = inferFromInit(element.initializer, sf);
  const rawType =
    typed?.type ?? inferred.type ?? (propName === "class" ? "string" : (INHERITED_PROP_TYPES[propName] ?? "unknown"));
  const optional = typed ? typed.optional || inferred.optional : true;
  const cleaned = cleanTypeText(optional ? rawType.replace(UNDEFINED_SUFFIX, "") : rawType);
  return {
    name: propName,
    type: cleaned,
    optional,
    ...(inferred.default !== undefined ? { default: inferred.default } : {}),
  };
}

function isPropsDeclaration(node: ts.Node, sf: ts.SourceFile): node is ts.VariableDeclaration {
  return (
    ts.isVariableDeclaration(node) &&
    node.initializer !== undefined &&
    ts.isCallExpression(node.initializer) &&
    node.initializer.expression.getText(sf) === "$props" &&
    ts.isObjectBindingPattern(node.name)
  );
}

function extractSvelteProps(file: string, coreExports: ReadonlyMap<string, ReadonlyMap<string, PropsRow>>): PropsRow[] {
  const source = readFileSync(file, "utf8");
  const scripts = [...source.matchAll(SCRIPT_BLOCK)].map((match) => match[1] ?? "").join("\n");
  if (!scripts.includes("$props")) return [];
  const sf = ts.createSourceFile(file, scripts, ts.ScriptTarget.ESNext, true);
  const tvVariants = new Map<string, Map<string, string>>();
  const localTypes = new Map<string, ts.TypeNode>();

  const collectDecls = (node: ts.Node): void => {
    if (ts.isTypeAliasDeclaration(node)) localTypes.set(node.name.text, node.type);
    else if (ts.isVariableDeclaration(node)) {
      const variants = collectTvVariants(node, sf);
      if (variants) tvVariants.set(variants[0], variants[1]);
    }
    ts.forEachChild(node, collectDecls);
  };
  collectDecls(sf);

  const ctx: SvelteScriptContext = { sf, tvVariants, localTypes, coreExports };
  const rows: PropsRow[] = [];
  const visitProps = (node: ts.Node): void => {
    if (isPropsDeclaration(node, sf) && ts.isObjectBindingPattern(node.name)) {
      const typeMap: PropTypeMap = new Map();
      extractPropMap(node.type, typeMap, ctx);
      for (const element of node.name.elements) {
        const row = bindingPropRow(element, typeMap, sf);
        if (row) rows.push(row);
      }
    }
    ts.forEachChild(node, visitProps);
  };
  visitProps(sf);
  return rows;
}

export function uiComponentProps(
  entries: readonly { name: string; file: string }[],
  coreFile: string,
  moduleExports?: ModuleExports,
): PropsTable {
  const { checker, exported } = moduleExports ?? createModuleExports(coreFile);
  const coreExports = new Map<string, Map<string, PropsRow>>();
  for (const [name, sym] of exported) {
    coreExports.set(name, new Map(rowsForSymbol(checker, sym).map((row) => [row.name, row])));
  }
  const table: PropsTable = {};
  for (const entry of entries) {
    const rows = extractSvelteProps(entry.file, coreExports);
    if (rows.length > 0) table[entry.name] = rows;
  }
  return table;
}

export const CORE_PROPS_FILE = resolve(import.meta.dirname, "../../packages/brand-core/src/props.ts");
