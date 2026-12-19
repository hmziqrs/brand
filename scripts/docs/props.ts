import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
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
const MAX_TYPE_DEPTH = 5;
const MAX_TYPE_TEXT_LEN = 1200;
const MAX_EXTERNAL_ALIAS_LEN = 300;
const EXTERNAL_PACKAGE_ENTRIES: Readonly<Record<string, string>> = {
  "bits-ui": resolve(import.meta.dirname, "../../packages/brand-svelte/node_modules/bits-ui/dist/index.d.ts"),
  paneforge: resolve(import.meta.dirname, "../../packages/brand-svelte/node_modules/paneforge/dist/index.d.ts"),
};
const SKIPPED_EXTERNAL_PROPS = new Set(["ref", "children", "child", "data-slot", "class", "style", "id"]);
const CORE_TYPE_FILES = [
  resolve(import.meta.dirname, "../../packages/brand-core/src/about-page.ts"),
  resolve(import.meta.dirname, "../../packages/brand-core/src/data.ts"),
  resolve(import.meta.dirname, "../../packages/brand-core/src/logo.ts"),
  resolve(import.meta.dirname, "../../packages/brand-core/src/tones.ts"),
  resolve(import.meta.dirname, "../../packages/brand-core/src/tweaks.ts"),
];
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
  "HTMLInputElement",
  "HTMLInputTypeAttribute",
  "KeyboardEvent",
  "Map",
  "MouseEvent",
  "NumberFormatOptions",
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

function collectTypeNodeSymbols(node: ts.Node | undefined, checker: ts.TypeChecker, out: Map<string, ts.Symbol>): void {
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
    collectTypeNodeSymbols(child, checker, out);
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
  const owner = type.aliasSymbol ?? type.symbol;
  if (owner && isLocalDeclaration(owner) && (type.flags & ts.TypeFlags.Object) !== 0) {
    for (const prop of type.getProperties()) children.push(checker.getTypeOfSymbol(prop));
  }
  for (const child of children) collectTypeSymbols(child, checker, out, visited);
}

function isLocalDeclaration(sym: ts.Symbol): boolean {
  const decl = sym.declarations?.[0];
  if (!decl) return false;
  return !decl.getSourceFile().fileName.includes("/node_modules/");
}

function shouldEvaluateAlias(text: string): boolean {
  return text.startsWith("Omit<") || /\btypeof\s+/.test(text);
}

function formatSymbolDecl(checker: ts.TypeChecker, exportSymbol: ts.Symbol): string | undefined {
  const sym = exportSymbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exportSymbol) : exportSymbol;
  if (!isLocalDeclaration(sym)) return undefined;
  const decl = sym.declarations?.[0];
  if (decl && ts.isTypeAliasDeclaration(decl)) {
    const rawText = cleanTypeText(decl.type.getText(decl.getSourceFile()));
    if (!shouldEvaluateAlias(rawText)) return shortenLiteralUnion(rawText);
    const evaluated = checker.typeToString(
      checker.getDeclaredTypeOfSymbol(sym),
      undefined,
      ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias,
    );
    return shortenLiteralUnion(cleanTypeText(evaluated));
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

type ExternalImport = { pkg: string; exported: string };
type ExternalPackage = {
  exported: Map<string, ts.Symbol>;
  aliases: Map<string, string>;
};
type ExternalTypes = {
  checker: ts.TypeChecker;
  packages: Map<string, ExternalPackage>;
};

let cachedExternalTypes: ExternalTypes | null = null;

function stripBlockComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "");
}

function collectPackageAliases(program: ts.Program, pkgDir: string): Map<string, string> {
  const aliases = new Map<string, string>();
  const prefix = `${pkgDir}/`;
  for (const sf of program.getSourceFiles()) {
    if (!sf.fileName.startsWith(prefix)) continue;
    for (const stmt of sf.statements) {
      if (!ts.isTypeAliasDeclaration(stmt) && !ts.isInterfaceDeclaration(stmt)) continue;
      if (stmt.typeParameters && stmt.typeParameters.length > 0) continue;
      const raw = formatAstTypeDecl(stmt, sf);
      const text = raw ? cleanTypeText(stripBlockComments(raw)) : undefined;
      if (text && text.length <= MAX_EXTERNAL_ALIAS_LEN && !aliases.has(stmt.name.text)) {
        aliases.set(stmt.name.text, text);
      }
    }
  }
  return aliases;
}

function loadExternalTypes(): ExternalTypes {
  if (cachedExternalTypes) return cachedExternalTypes;
  const entries = Object.entries(EXTERNAL_PACKAGE_ENTRIES).filter(([, file]) => existsSync(file));
  const files = entries.map(([, file]) => file);
  const program = ts.createProgram(files, {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    skipLibCheck: true,
  });
  const checker = program.getTypeChecker();
  const packages = new Map<string, ExternalPackage>();
  for (const [pkg, file] of entries) {
    const sf = program.getSourceFile(file);
    const mod = sf ? checker.getSymbolAtLocation(sf) : undefined;
    const exported = new Map((mod ? checker.getExportsOfModule(mod) : []).map((s) => [s.name, s]));
    const aliases = collectPackageAliases(program, dirname(file));
    packages.set(pkg, { exported, aliases });
  }
  cachedExternalTypes = { checker, packages };
  return cachedExternalTypes;
}

function addNamedExternalImport(clause: ts.NamedImports, pkg: string, out: Map<string, ExternalImport>): void {
  for (const el of clause.elements) {
    out.set(el.name.text, { pkg, exported: el.propertyName?.text ?? el.name.text });
  }
}

function parseExternalImports(sf: ts.SourceFile): Map<string, ExternalImport> {
  const out = new Map<string, ExternalImport>();
  for (const stmt of sf.statements) {
    if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier)) continue;
    const pkg = stmt.moduleSpecifier.text;
    if (!(pkg in EXTERNAL_PACKAGE_ENTRIES)) continue;
    const bindings = stmt.importClause?.namedBindings;
    if (!bindings) continue;
    if (ts.isNamespaceImport(bindings)) out.set(bindings.name.text, { pkg, exported: "" });
    else addNamedExternalImport(bindings, pkg, out);
  }
  return out;
}

function unwrapGeneric(text: string, name: string, format: (arg: string) => string): string {
  const marker = `${name}<`;
  let out = "";
  let pos = 0;
  while (pos < text.length) {
    const idx = text.indexOf(marker, pos);
    if (idx === -1) return out + text.slice(pos);
    out += text.slice(pos, idx);
    let depth = 1;
    let cursor = idx + marker.length;
    while (cursor < text.length && depth > 0) {
      if (text[cursor] === "<") depth++;
      else if (text[cursor] === ">") depth--;
      cursor++;
    }
    if (depth !== 0) return out + text.slice(idx);
    out += format(text.slice(idx + marker.length, cursor - 1).trim());
    pos = cursor;
  }
  return out;
}

function expandExternalAliases(raw: string, aliases: ReadonlyMap<string, string>): string {
  if (raw.includes("FullAutoFill") || raw.includes("section-${string}")) {
    return raw.includes("null") ? "string | null" : "string";
  }
  let out = unwrapGeneric(raw, "OnChangeFn", (arg) => `(value: ${arg}) => void`);
  for (let pass = 0; pass < 2; pass++) {
    const next = out.replace(PASCAL_REF, (name) => {
      if (SKIPPED_TYPE_GLOBALS.has(name)) return name;
      const target = aliases.get(name);
      return target && !target.includes(name) ? target : name;
    });
    if (next === out) break;
    out = next;
  }
  return cleanTypeText(out);
}

function findExternalPropsSymbol(pkg: ExternalPackage, imp: ExternalImport, member: string): ts.Symbol | undefined {
  const candidates = [
    `${imp.exported}${member}WithoutHTML`,
    `${member}WithoutHTML`,
    `${imp.exported}${member}`,
    member,
  ];
  for (const name of candidates) {
    const sym = pkg.exported.get(name);
    if (sym) return sym;
  }
  return undefined;
}

function formatExternalPropType(
  checker: ts.TypeChecker,
  prop: ts.Symbol,
  aliases: ReadonlyMap<string, string>,
  optional: boolean,
): string {
  const decl = prop.declarations?.[0];
  if (decl && ts.isPropertySignature(decl) && decl.type) {
    const nodeText = decl.type.getText(decl.getSourceFile());
    if (nodeText.includes("FullAutoFill")) return nodeText.includes("null") ? "string | null" : "string";
  }
  const type = checker.getTypeOfSymbol(prop);
  const raw = checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation);
  const expanded = expandExternalAliases(raw, aliases);
  return cleanTypeText(optional ? expanded.replace(UNDEFINED_SUFFIX, "") : expanded);
}

function componentExportsArg(type: ts.TypeNode): ts.TypeNode | undefined {
  if (ts.isTypeReferenceNode(type)) {
    const isComponent =
      (ts.isIdentifier(type.typeName) && type.typeName.text === "Component") ||
      (ts.isQualifiedName(type.typeName) && type.typeName.right.text === "Component");
    return isComponent ? type.typeArguments?.[1] : undefined;
  }
  if (ts.isImportTypeNode(type) && type.qualifier) {
    const right = ts.isIdentifier(type.qualifier) ? type.qualifier.text : type.qualifier.right.text;
    return right === "Component" ? type.typeArguments?.[1] : undefined;
  }
  return undefined;
}

function extractComponentExportsFromDecl(decl: ts.Declaration | undefined): string | undefined {
  if (!decl || !ts.isVariableDeclaration(decl) || !decl.type) return undefined;
  const exportsArg = componentExportsArg(decl.type);
  if (!exportsArg) return undefined;
  return cleanTypeText(stripBlockComments(exportsArg.getText(decl.getSourceFile())));
}

function resolveAliasedExport(sym: ts.Symbol | undefined, checker: ts.TypeChecker): ts.Symbol | undefined {
  if (!sym) return undefined;
  return sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
}

function resolveExternalComponentExports(
  alias: string,
  member: string,
  imports: ReadonlyMap<string, ExternalImport>,
  external: ExternalTypes,
): string | undefined {
  const imp = imports.get(alias);
  const pkg = imp ? external.packages.get(imp.pkg) : undefined;
  if (!imp || !pkg) return undefined;
  const rootSym = resolveAliasedExport(pkg.exported.get(imp.exported || member), external.checker);
  if (!rootSym) return undefined;
  const memberSym = imp.exported
    ? resolveAliasedExport(
        external.checker.getExportsOfModule(rootSym).find((s) => s.name === member),
        external.checker,
      )
    : rootSym;
  const decl = memberSym?.declarations?.[0];
  return extractComponentExportsFromDecl(decl);
}

function resolveExternalQualifiedRef(
  node: ts.TypeNode,
  imports: ReadonlyMap<string, ExternalImport>,
  external: ExternalTypes,
): string | undefined {
  if (!ts.isTypeReferenceNode(node) || !ts.isQualifiedName(node.typeName)) return undefined;
  if (!ts.isIdentifier(node.typeName.left)) return undefined;
  return resolveExternalComponentExports(node.typeName.left.text, node.typeName.right.text, imports, external);
}

function resolveExternalIndexedAccess(
  node: ts.IndexedAccessTypeNode,
  imports: ReadonlyMap<string, ExternalImport>,
  external: ExternalTypes,
): string | undefined {
  const obj = node.objectType;
  if (!ts.isTypeReferenceNode(obj) || !ts.isQualifiedName(obj.typeName) || !ts.isIdentifier(obj.typeName.left))
    return undefined;
  if (!ts.isLiteralTypeNode(node.indexType) || !ts.isStringLiteral(node.indexType.literal)) return undefined;
  const imp = imports.get(obj.typeName.left.text);
  const pkg = imp ? external.packages.get(imp.pkg) : undefined;
  if (!imp || !pkg) return undefined;
  const sym = resolveAliasedExport(findExternalPropsSymbol(pkg, imp, obj.typeName.right.text), external.checker);
  if (!sym) return undefined;
  const prop = external.checker.getDeclaredTypeOfSymbol(sym).getProperty(node.indexType.literal.text);
  if (!prop) return undefined;
  return formatExternalPropType(external.checker, prop, pkg.aliases, true);
}

function rowsForExternalSymbol(
  checker: ts.TypeChecker,
  sym: ts.Symbol,
  aliases: ReadonlyMap<string, string>,
  omitted: ReadonlySet<string>,
  forceOptional: boolean,
): PropsRow[] {
  const target = resolveAliasedExport(sym, checker) ?? sym;
  const type = checker.getDeclaredTypeOfSymbol(target);
  const rows: PropsRow[] = [];
  for (const prop of type.getProperties()) {
    const name = prop.getName();
    if (SKIPPED_EXTERNAL_PROPS.has(name) || omitted.has(name)) continue;
    const optional = forceOptional || (prop.flags & ts.SymbolFlags.Optional) !== 0;
    rows.push({ name, type: formatExternalPropType(checker, prop, aliases, optional), optional });
  }
  return rows;
}

function collectExternalPropsFromRef(
  node: ts.TypeReferenceNode,
  imports: ReadonlyMap<string, ExternalImport>,
  external: ExternalTypes,
  omitted: ReadonlySet<string>,
  forceOptional: boolean,
): PropsRow[] {
  if (ts.isIdentifier(node.typeName)) {
    const name = node.typeName.text;
    const firstArg = node.typeArguments?.[0];
    if (!firstArg) return [];
    if (WRAPPER_TYPES.has(name))
      return collectExternalPropsFromNode(firstArg, imports, external, omitted, forceOptional);
    if (name === "Partial") return collectExternalPropsFromNode(firstArg, imports, external, omitted, true);
    if (name === "Omit") {
      const nextOmitted = new Set([...omitted, ...literalKeys(node.typeArguments?.[1])]);
      return collectExternalPropsFromNode(firstArg, imports, external, nextOmitted, forceOptional);
    }
    return [];
  }
  if (!ts.isQualifiedName(node.typeName) || !ts.isIdentifier(node.typeName.left)) return [];
  const imp = imports.get(node.typeName.left.text);
  const pkg = imp ? external.packages.get(imp.pkg) : undefined;
  if (!imp || !pkg) return [];
  const sym = findExternalPropsSymbol(pkg, imp, node.typeName.right.text);
  return sym ? rowsForExternalSymbol(external.checker, sym, pkg.aliases, omitted, forceOptional) : [];
}

function collectExternalPropsFromNode(
  node: ts.TypeNode | undefined,
  imports: ReadonlyMap<string, ExternalImport>,
  external: ExternalTypes,
  omitted: ReadonlySet<string>,
  forceOptional: boolean,
): PropsRow[] {
  if (!node) return [];
  if (ts.isParenthesizedTypeNode(node)) {
    return collectExternalPropsFromNode(node.type, imports, external, omitted, forceOptional);
  }
  if (ts.isIntersectionTypeNode(node)) {
    return node.types.flatMap((member) =>
      collectExternalPropsFromNode(member, imports, external, omitted, forceOptional),
    );
  }
  if (ts.isTypeReferenceNode(node)) {
    return collectExternalPropsFromRef(node, imports, external, omitted, forceOptional);
  }
  return [];
}

function collectConstTupleLiterals(node: ts.VariableDeclaration): [string, string] | undefined {
  if (!ts.isIdentifier(node.name) || !node.initializer || !ts.isAsExpression(node.initializer)) return undefined;
  const { expression, type } = node.initializer;
  if (!ts.isTypeReferenceNode(type) || !ts.isIdentifier(type.typeName) || type.typeName.text !== "const")
    return undefined;
  if (!ts.isArrayLiteralExpression(expression) || expression.elements.length === 0) return undefined;
  const parts: string[] = [];
  for (const el of expression.elements) {
    if (ts.isStringLiteral(el) || ts.isNoSubstitutionTemplateLiteral(el)) parts.push(JSON.stringify(el.text));
    else if (ts.isNumericLiteral(el)) parts.push(el.text);
    else return undefined;
  }
  return [node.name.text, parts.join(" | ")];
}

function resolveTupleIndexedAccess(node: ts.TypeNode, tuples: ReadonlyMap<string, string>): string | undefined {
  if (!ts.isIndexedAccessTypeNode(node) || !ts.isParenthesizedTypeNode(node.objectType)) return undefined;
  if (node.indexType.kind !== ts.SyntaxKind.NumberKeyword) return undefined;
  const inner = node.objectType.type;
  if (!ts.isTypeQueryNode(inner) || !ts.isIdentifier(inner.exprName)) return undefined;
  return tuples.get(inner.exprName.text);
}

function collectFileValueMaps(sf: ts.SourceFile): {
  tvVariants: Map<string, Map<string, string>>;
  tuples: Map<string, string>;
} {
  const tvVariants = new Map<string, Map<string, string>>();
  const tuples = new Map<string, string>();
  const visit = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node)) {
      const variants = collectTvVariants(node, sf);
      if (variants) tvVariants.set(variants[0], variants[1]);
      const tuple = collectConstTupleLiterals(node);
      if (tuple) tuples.set(tuple[0], tuple[1]);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return { tvVariants, tuples };
}

function formatAstTypeDecl(
  node: ts.Node,
  sf: ts.SourceFile,
  tvVariants?: ReadonlyMap<string, ReadonlyMap<string, string>>,
  tuples?: ReadonlyMap<string, string>,
  externalImports?: ReadonlyMap<string, ExternalImport>,
): string | undefined {
  if (ts.isTypeAliasDeclaration(node)) {
    if (tvVariants && ts.isIndexedAccessTypeNode(node.type)) {
      const variant = variantLookup(node.type, tvVariants);
      if (variant) return variant;
    }
    if (tuples) {
      const tupleUnion = resolveTupleIndexedAccess(node.type, tuples);
      if (tupleUnion) return tupleUnion;
    }
    if (externalImports && externalImports.size > 0) {
      const external = resolveExternalQualifiedRef(node.type, externalImports, loadExternalTypes());
      if (external) return external;
    }
    return shortenLiteralUnion(cleanTypeText(node.type.getText(sf)));
  }
  if (ts.isInterfaceDeclaration(node)) {
    const parts = node.members.map((member) => cleanTypeText(member.getText(sf).replace(/;$/, "")));
    return parts.length > 0 ? `{ ${parts.join("; ")} }` : undefined;
  }
  return undefined;
}

function addLocalDeclsFromFile(file: string, out: Map<string, string>, seenFiles: Set<string>): void {
  if (seenFiles.has(file) || !existsSync(file)) return;
  seenFiles.add(file);
  const raw = readFileSync(file, "utf8");
  const text = file.endsWith(".svelte") ? [...raw.matchAll(SCRIPT_BLOCK)].map((m) => m[1] ?? "").join("\n") : raw;
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.ESNext, true);
  const { tvVariants, tuples } = collectFileValueMaps(sf);
  const externalImports = parseExternalImports(sf);
  const dir = dirname(file);
  for (const stmt of sf.statements) {
    if (ts.isTypeAliasDeclaration(stmt) || ts.isInterfaceDeclaration(stmt)) {
      const formatted = formatAstTypeDecl(stmt, sf, tvVariants, tuples, externalImports);
      if (formatted && !out.has(stmt.name.text)) out.set(stmt.name.text, formatted);
      continue;
    }
    if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier)) continue;
    const spec = stmt.moduleSpecifier.text;
    if (!spec.startsWith(".")) continue;
    const base = resolve(dir, spec.replace(/\.js$/, ""));
    for (const candidate of [`${base}.ts`, `${base}.svelte.ts`, base]) {
      if (candidate.endsWith(".ts") && existsSync(candidate)) {
        addLocalDeclsFromFile(candidate, out, seenFiles);
        break;
      }
    }
  }
}

export function collectLocalTypeDefs(componentFiles: readonly string[]): Map<string, string> {
  const out = new Map<string, string>();
  const seenFiles = new Set<string>();
  for (const file of CORE_TYPE_FILES) addLocalDeclsFromFile(file, out, seenFiles);
  for (const file of componentFiles) addLocalDeclsFromFile(file, out, seenFiles);
  return out;
}

export function referencedTypes(
  table: PropsTable,
  componentProps: PropsTable,
  moduleExports: ModuleExports,
  localTypeDefs?: ReadonlyMap<string, string>,
): Record<string, string> {
  const { checker } = moduleExports;
  const symbols = collectRefSymbols(table, moduleExports);
  const skip = new Set<string>();
  const out: Record<string, string> = {};
  const seen = new Set<string>();
  const queue = seedRefQueue(table, componentProps, skip, seen);
  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    if (!item) continue;
    const sym = symbols.get(item.name);
    const text = (sym ? formatSymbolDecl(checker, sym) : undefined) ?? localTypeDefs?.get(item.name);
    if (!text || text === item.name || text.length > MAX_TYPE_TEXT_LEN) continue;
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
  externalImports: ReadonlyMap<string, ExternalImport>;
};

function variantLookup(
  node: ts.IndexedAccessTypeNode,
  tvVariants: ReadonlyMap<string, ReadonlyMap<string, string>>,
): string | undefined {
  const obj = node.objectType;
  if (!ts.isTypeReferenceNode(obj) || !ts.isIdentifier(obj.typeName) || obj.typeName.text !== "VariantProps")
    return undefined;
  const arg = obj.typeArguments?.[0];
  if (!arg || !ts.isTypeQueryNode(arg) || !ts.isIdentifier(arg.exprName)) return undefined;
  if (!ts.isLiteralTypeNode(node.indexType) || !ts.isStringLiteral(node.indexType.literal)) return undefined;
  return tvVariants.get(arg.exprName.text)?.get(node.indexType.literal.text);
}

function resolveTypeText(node: ts.TypeNode, ctx: SvelteScriptContext): string {
  if (ts.isIndexedAccessTypeNode(node)) {
    const resolved = variantLookup(node, ctx.tvVariants);
    if (resolved) return resolved;
    if (ctx.externalImports.size > 0) {
      const extIndexed = resolveExternalIndexedAccess(node, ctx.externalImports, loadExternalTypes());
      if (extIndexed) return extIndexed;
    }
  }
  if (ctx.externalImports.size > 0) {
    const extRef = resolveExternalQualifiedRef(node, ctx.externalImports, loadExternalTypes());
    if (extRef) return extRef;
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

function shouldUpgradePropType(current: string, candidate: string): boolean {
  if (current === "unknown") return true;
  if (current === "string" && candidate !== "string") return true;
  return current.includes("Primitive.") || current.includes("VariantProps<");
}

function mergeExternalRestProps(
  rows: PropsRow[],
  typeNode: ts.TypeNode | undefined,
  externalImports: ReadonlyMap<string, ExternalImport>,
): void {
  if (externalImports.size === 0 || !typeNode) return;
  const extRows = collectExternalPropsFromNode(typeNode, externalImports, loadExternalTypes(), new Set(), false);
  for (const ext of extRows) {
    const existing = rows.find((row) => row.name === ext.name);
    if (!existing) {
      rows.push(ext);
      continue;
    }
    if (shouldUpgradePropType(existing.type, ext.type)) existing.type = ext.type;
  }
}

function extractSvelteProps(file: string, coreExports: ReadonlyMap<string, ReadonlyMap<string, PropsRow>>): PropsRow[] {
  const source = readFileSync(file, "utf8");
  const scripts = [...source.matchAll(SCRIPT_BLOCK)].map((match) => match[1] ?? "").join("\n");
  if (!scripts.includes("$props")) return [];
  const sf = ts.createSourceFile(file, scripts, ts.ScriptTarget.ESNext, true);
  const { tvVariants } = collectFileValueMaps(sf);
  const externalImports = parseExternalImports(sf);
  const localTypes = new Map<string, ts.TypeNode>();

  const collectDecls = (node: ts.Node): void => {
    if (ts.isTypeAliasDeclaration(node)) localTypes.set(node.name.text, node.type);
    ts.forEachChild(node, collectDecls);
  };
  collectDecls(sf);

  const ctx: SvelteScriptContext = { sf, tvVariants, localTypes, coreExports, externalImports };
  const rows: PropsRow[] = [];
  const visitProps = (node: ts.Node): void => {
    if (isPropsDeclaration(node, sf) && ts.isObjectBindingPattern(node.name)) {
      const typeMap: PropTypeMap = new Map();
      extractPropMap(node.type, typeMap, ctx);
      for (const element of node.name.elements) {
        const row = bindingPropRow(element, typeMap, sf);
        if (row) rows.push(row);
      }
      if (node.name.elements.some((element) => element.dotDotDotToken !== undefined)) {
        mergeExternalRestProps(rows, node.type, externalImports);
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
