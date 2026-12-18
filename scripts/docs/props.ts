import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import type { PropsRow, PropsTable } from "../../packages/brand-roster/docs.ts";

export type PropsExtract = { table: PropsTable; missing: string[] };

const UNDEFINED_SUFFIX = / \| undefined$/;
const SCRIPT_BLOCK = /<script\b[^>]*>([\s\S]*?)<\/script>/g;
const WRAPPER_TYPES = new Set(["WithElementRef", "WithoutChildren", "WithoutChild", "WithoutChildrenOrChild"]);
const SKIPPED_UI_PROPS = new Set(["ref", "children", "data-slot"]);

function createModuleExports(file: string): {
  checker: ts.TypeChecker;
  exported: Map<string, ts.Symbol>;
} {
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

export function propsTable(typeNames: readonly string[], file: string): PropsExtract {
  const { checker, exported } = createModuleExports(file);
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
  const text = checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation);
  return {
    name: prop.getName(),
    type: optional ? text.replace(UNDEFINED_SUFFIX, "") : text,
    optional,
  };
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

function inferFromInit(init: ts.Expression | undefined, sf: ts.SourceFile): { type?: string; optional: boolean } {
  if (!init) return { optional: false };
  if (ts.isCallExpression(init) && init.expression.getText(sf) === "$bindable") {
    const arg = init.arguments[0];
    return arg ? { type: inferFromInit(arg, sf).type, optional: true } : { optional: true };
  }
  if (init.kind === ts.SyntaxKind.TrueKeyword || init.kind === ts.SyntaxKind.FalseKeyword)
    return { type: "boolean", optional: true };
  if (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) return { type: "string", optional: true };
  if (ts.isNumericLiteral(init)) return { type: "number", optional: true };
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
  const rawType = typed?.type ?? inferred.type ?? (propName === "class" ? "string" : "unknown");
  const optional = typed ? typed.optional || inferred.optional : true;
  return { name: propName, type: optional ? rawType.replace(UNDEFINED_SUFFIX, "") : rawType, optional };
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

export function uiComponentProps(entries: readonly { name: string; file: string }[], coreFile: string): PropsTable {
  const { checker, exported } = createModuleExports(coreFile);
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
