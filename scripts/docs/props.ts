import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import {
  IndexKind,
  ModuleKind,
  ModuleResolutionKind,
  ScriptKind,
  ScriptTarget,
  SymbolFlags,
  TypeFlags,
  TypeFormatFlags,
  API,
  type Checker,
  type Program,
  type Symbol as TsSymbol,
  type Type,
} from "typescript/sync";
import {
  SyntaxKind,
  isArrayLiteralExpression,
  isArrowFunction,
  isAsExpression,
  isCallExpression,
  isIdentifier,
  isImportDeclaration,
  isImportTypeNode,
  isIndexedAccessTypeNode,
  isInterfaceDeclaration,
  isIntersectionTypeNode,
  isLiteralTypeNode,
  isNamespaceImport,
  isNoSubstitutionTemplateLiteral,
  isNumericLiteral,
  isObjectBindingPattern,
  isObjectLiteralExpression,
  isParenthesizedTypeNode,
  isPropertyAssignment,
  isPropertySignatureDeclaration,
  isQualifiedName,
  isShorthandPropertyAssignment,
  isStringLiteral,
  isTypeAliasDeclaration,
  isTypeLiteralNode,
  isTypeQueryNode,
  isTypeReferenceNode,
  isUnionTypeNode,
  isVariableDeclaration,
  type BindingElement,
  type Declaration,
  type Expression,
  type IndexedAccessTypeNode,
  type NamedImports,
  type Node,
  type ObjectLiteralElementLike,
  type PropertyAssignment,
  type SourceFile,
  type TypeLiteralNode,
  type TypeNode,
  type TypeReferenceNode,
  type VariableDeclaration,
} from "typescript/ast";
import type { PropsRow, PropsTable } from "../../packages/brand-roster/docs.ts";

export type PropsExtract = { table: PropsTable; missing: string[] };
export type ModuleExports = { checker: Checker; exported: Map<string, TsSymbol> };

let sharedApi: API | null = null;

function getApi(): API {
  sharedApi ??= new API({});
  return sharedApi;
}

function withSourceFile<T>(file: string, text: string, fn: (sf: SourceFile) => T): T {
  const retained = getApi().createSourceFile(file, text, { scriptKind: ScriptKind.TS });
  try {
    return fn(retained.sourceFile);
  } finally {
    retained.dispose();
  }
}

function firstDecl(sym: TsSymbol): Declaration | undefined {
  return sym.declarations[0]?.resolve();
}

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
  const program = getApi().createProgram([file], {
    strict: true,
    noEmit: true,
    target: ScriptTarget.ESNext,
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler,
    allowImportingTsExtensions: true,
    skipLibCheck: true,
  });
  const checker = program.getProject().checker;
  const source = program.getSourceFile(file);
  const moduleSymbol = source ? checker.getSymbolOfSourceFile(source.fileName) : undefined;
  const exported = new Map((moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []).map((s) => [s.name, s]));
  return { checker, exported };
}

function rowsForSymbol(checker: Checker, exportSymbol: TsSymbol): PropsRow[] {
  const symbol = exportSymbol.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(exportSymbol) : exportSymbol;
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

function rowFor(checker: Checker, prop: TsSymbol): PropsRow {
  const type = checker.getTypeOfSymbol(prop);
  const optional = (prop.flags & SymbolFlags.Optional) !== 0;
  const raw = checker.typeToString(type, undefined, TypeFormatFlags.NoTruncation);
  const text = cleanTypeText(optional ? raw.replace(UNDEFINED_SUFFIX, "") : raw);
  return {
    name: prop.name,
    type: text,
    optional,
  };
}

function collectTypeNodeSymbols(node: Node | undefined, checker: Checker, out: Map<string, TsSymbol>): void {
  if (!node) return;
  if (isTypeReferenceNode(node)) {
    const sym = checker.getSymbolAtLocation(node.typeName);
    const name = isIdentifier(node.typeName) ? node.typeName.text : undefined;
    if (sym && name && !out.has(name)) out.set(name, sym);
    if (node.typeArguments) {
      for (const arg of node.typeArguments) collectTypeNodeSymbols(arg, checker, out);
    }
    return;
  }
  node.forEachChild((child) => {
    collectTypeNodeSymbols(child, checker, out);
  });
}

function recordTypeSymbol(sym: TsSymbol | undefined, out: Map<string, TsSymbol>): void {
  if (!sym || sym.name === "__type" || sym.name === "__object") return;
  if (!out.has(sym.name)) out.set(sym.name, sym);
}

function collectTypeSymbols(type: Type, checker: Checker, out: Map<string, TsSymbol>, visited: Set<Type>): void {
  if (visited.has(type) || visited.size > 5000) return;
  visited.add(type);
  const aliasSymbol = type.getAliasSymbol();
  const symbol = type.getSymbol();
  recordTypeSymbol(aliasSymbol, out);
  recordTypeSymbol(symbol, out);
  const children: Type[] = [
    ...type.getAliasTypeArguments(),
    ...(type.isUnionType() || type.isIntersectionType() ? type.getTypes() : []),
    ...(type.isTypeReference() ? checker.getTypeArguments(type) : []),
  ];
  const numIndex = checker.getIndexTypeOfType(type, IndexKind.Number);
  if (numIndex) children.push(numIndex);
  const owner = aliasSymbol ?? symbol;
  if (owner && isLocalDeclaration(owner) && (type.flags & TypeFlags.Object) !== 0) {
    for (const prop of type.getProperties()) children.push(checker.getTypeOfSymbol(prop));
  }
  for (const child of children) collectTypeSymbols(child, checker, out, visited);
}

function isLocalDeclaration(sym: TsSymbol): boolean {
  const decl = firstDecl(sym);
  if (!decl) return false;
  return !decl.getSourceFile().fileName.includes("/node_modules/");
}

function shouldEvaluateAlias(text: string): boolean {
  return text.startsWith("Omit<") || /\btypeof\s+/.test(text);
}

function formatSymbolDecl(checker: Checker, exportSymbol: TsSymbol): string | undefined {
  const sym = exportSymbol.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(exportSymbol) : exportSymbol;
  if (!isLocalDeclaration(sym)) return undefined;
  const decl = firstDecl(sym);
  if (decl && isTypeAliasDeclaration(decl)) {
    const rawText = cleanTypeText(decl.type.getText(decl.getSourceFile()));
    if (!shouldEvaluateAlias(rawText)) return shortenLiteralUnion(rawText);
    const evaluated = checker.typeToString(
      checker.getDeclaredTypeOfSymbol(sym),
      undefined,
      TypeFormatFlags.NoTruncation | TypeFormatFlags.InTypeAlias,
    );
    return shortenLiteralUnion(cleanTypeText(evaluated));
  }
  if (decl && isInterfaceDeclaration(decl)) {
    const sf = decl.getSourceFile();
    const parts = decl.members.map((member) => cleanTypeText(member.getText(sf).replace(/;$/, "")));
    return parts.length > 0 ? `{ ${parts.join("; ")} }` : undefined;
  }
  if ((sym.flags & (SymbolFlags.TypeAlias | SymbolFlags.Interface)) === 0) return undefined;
  const raw = checker.typeToString(
    checker.getDeclaredTypeOfSymbol(sym),
    undefined,
    TypeFormatFlags.NoTruncation | TypeFormatFlags.InTypeAlias,
  );
  return shortenLiteralUnion(cleanTypeText(raw));
}

function collectRefSymbols(table: PropsTable, moduleExports: ModuleExports): Map<string, TsSymbol> {
  const { checker, exported } = moduleExports;
  const symbols = new Map<string, TsSymbol>(exported);
  const visited = new Set<Type>();
  for (const name of Object.keys(table)) {
    const sym = exported.get(name);
    if (!sym) continue;
    const aliased = sym.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
    const declared = checker.getDeclaredTypeOfSymbol(aliased);
    for (const prop of declared.getProperties()) {
      const decl = firstDecl(prop);
      if (decl && isPropertySignatureDeclaration(decl)) collectTypeNodeSymbols(decl.type, checker, symbols);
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
  exported: Map<string, TsSymbol>;
  aliases: Map<string, string>;
};
type ExternalTypes = {
  checker: Checker;
  packages: Map<string, ExternalPackage>;
};

let cachedExternalTypes: ExternalTypes | null = null;

function stripBlockComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "");
}

function collectPackageAliases(program: Program, pkgDir: string): Map<string, string> {
  const aliases = new Map<string, string>();
  const prefix = `${pkgDir}/`;
  for (const fileName of program.getSourceFileNames()) {
    if (!fileName.startsWith(prefix)) continue;
    const sf = program.getSourceFile(fileName);
    if (!sf) continue;
    for (const stmt of sf.statements) {
      if (!isTypeAliasDeclaration(stmt) && !isInterfaceDeclaration(stmt)) continue;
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
  const program = getApi().createProgram(files, {
    strict: true,
    noEmit: true,
    target: ScriptTarget.ESNext,
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler,
    skipLibCheck: true,
  });
  const checker = program.getProject().checker;
  const packages = new Map<string, ExternalPackage>();
  for (const [pkg, file] of entries) {
    const sf = program.getSourceFile(file);
    const mod = sf ? checker.getSymbolOfSourceFile(sf.fileName) : undefined;
    const exported = new Map((mod ? checker.getExportsOfModule(mod) : []).map((s) => [s.name, s]));
    const aliases = collectPackageAliases(program, dirname(file));
    packages.set(pkg, { exported, aliases });
  }
  cachedExternalTypes = { checker, packages };
  return cachedExternalTypes;
}

function addNamedExternalImport(clause: NamedImports, pkg: string, out: Map<string, ExternalImport>): void {
  for (const el of clause.elements) {
    out.set(el.name.text, { pkg, exported: el.propertyName?.text ?? el.name.text });
  }
}

function parseExternalImports(sf: SourceFile): Map<string, ExternalImport> {
  const out = new Map<string, ExternalImport>();
  for (const stmt of sf.statements) {
    if (!isImportDeclaration(stmt) || !isStringLiteral(stmt.moduleSpecifier)) continue;
    const pkg = stmt.moduleSpecifier.text;
    if (!(pkg in EXTERNAL_PACKAGE_ENTRIES)) continue;
    const bindings = stmt.importClause?.namedBindings;
    if (!bindings) continue;
    if (isNamespaceImport(bindings)) out.set(bindings.name.text, { pkg, exported: "" });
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

function findExternalPropsSymbol(pkg: ExternalPackage, imp: ExternalImport, member: string): TsSymbol | undefined {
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
  checker: Checker,
  prop: TsSymbol,
  aliases: ReadonlyMap<string, string>,
  optional: boolean,
): string {
  const decl = firstDecl(prop);
  if (decl && isPropertySignatureDeclaration(decl) && decl.type) {
    const nodeText = decl.type.getText(decl.getSourceFile());
    if (nodeText.includes("FullAutoFill")) return nodeText.includes("null") ? "string | null" : "string";
  }
  const type = checker.getTypeOfSymbol(prop);
  const raw = checker.typeToString(type, undefined, TypeFormatFlags.NoTruncation);
  const expanded = expandExternalAliases(raw, aliases);
  return cleanTypeText(optional ? expanded.replace(UNDEFINED_SUFFIX, "") : expanded);
}

function componentExportsArg(type: TypeNode): TypeNode | undefined {
  if (isTypeReferenceNode(type)) {
    const isComponent =
      (isIdentifier(type.typeName) && type.typeName.text === "Component") ||
      (isQualifiedName(type.typeName) && type.typeName.right.text === "Component");
    return isComponent ? type.typeArguments?.[1] : undefined;
  }
  if (isImportTypeNode(type) && type.qualifier) {
    const right = isIdentifier(type.qualifier) ? type.qualifier.text : type.qualifier.right.text;
    return right === "Component" ? type.typeArguments?.[1] : undefined;
  }
  return undefined;
}

function extractComponentExportsFromDecl(decl: Declaration | undefined): string | undefined {
  if (!decl || !isVariableDeclaration(decl) || !decl.type) return undefined;
  const exportsArg = componentExportsArg(decl.type);
  if (!exportsArg) return undefined;
  return cleanTypeText(stripBlockComments(exportsArg.getText(decl.getSourceFile())));
}

function resolveAliasedExport(sym: TsSymbol | undefined, checker: Checker): TsSymbol | undefined {
  if (!sym) return undefined;
  return sym.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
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
  const decl = memberSym ? firstDecl(memberSym) : undefined;
  return extractComponentExportsFromDecl(decl);
}

function resolveExternalQualifiedRef(
  node: TypeNode,
  imports: ReadonlyMap<string, ExternalImport>,
  external: ExternalTypes,
): string | undefined {
  if (!isTypeReferenceNode(node) || !isQualifiedName(node.typeName)) return undefined;
  if (!isIdentifier(node.typeName.left)) return undefined;
  return resolveExternalComponentExports(node.typeName.left.text, node.typeName.right.text, imports, external);
}

function resolveExternalIndexedAccess(
  node: IndexedAccessTypeNode,
  imports: ReadonlyMap<string, ExternalImport>,
  external: ExternalTypes,
): string | undefined {
  const obj = node.objectType;
  if (!isTypeReferenceNode(obj) || !isQualifiedName(obj.typeName) || !isIdentifier(obj.typeName.left)) return undefined;
  if (!isLiteralTypeNode(node.indexType) || !isStringLiteral(node.indexType.literal)) return undefined;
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
  checker: Checker,
  sym: TsSymbol,
  aliases: ReadonlyMap<string, string>,
  omitted: ReadonlySet<string>,
  forceOptional: boolean,
): PropsRow[] {
  const target = resolveAliasedExport(sym, checker) ?? sym;
  const type = checker.getDeclaredTypeOfSymbol(target);
  const rows: PropsRow[] = [];
  for (const prop of type.getProperties()) {
    const name = prop.name;
    if (SKIPPED_EXTERNAL_PROPS.has(name) || omitted.has(name)) continue;
    const optional = forceOptional || (prop.flags & SymbolFlags.Optional) !== 0;
    rows.push({ name, type: formatExternalPropType(checker, prop, aliases, optional), optional });
  }
  return rows;
}

function collectExternalPropsFromRef(
  node: TypeReferenceNode,
  imports: ReadonlyMap<string, ExternalImport>,
  external: ExternalTypes,
  omitted: ReadonlySet<string>,
  forceOptional: boolean,
): PropsRow[] {
  if (isIdentifier(node.typeName)) {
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
  if (!isQualifiedName(node.typeName) || !isIdentifier(node.typeName.left)) return [];
  const imp = imports.get(node.typeName.left.text);
  const pkg = imp ? external.packages.get(imp.pkg) : undefined;
  if (!imp || !pkg) return [];
  const sym = findExternalPropsSymbol(pkg, imp, node.typeName.right.text);
  return sym ? rowsForExternalSymbol(external.checker, sym, pkg.aliases, omitted, forceOptional) : [];
}

function collectExternalPropsFromNode(
  node: TypeNode | undefined,
  imports: ReadonlyMap<string, ExternalImport>,
  external: ExternalTypes,
  omitted: ReadonlySet<string>,
  forceOptional: boolean,
): PropsRow[] {
  if (!node) return [];
  if (isParenthesizedTypeNode(node)) {
    return collectExternalPropsFromNode(node.type, imports, external, omitted, forceOptional);
  }
  if (isIntersectionTypeNode(node)) {
    return node.types.flatMap((member) =>
      collectExternalPropsFromNode(member, imports, external, omitted, forceOptional),
    );
  }
  if (isTypeReferenceNode(node)) {
    return collectExternalPropsFromRef(node, imports, external, omitted, forceOptional);
  }
  return [];
}

function collectConstTupleLiterals(node: VariableDeclaration): [string, string] | undefined {
  if (!isIdentifier(node.name) || !node.initializer || !isAsExpression(node.initializer)) return undefined;
  const { expression, type } = node.initializer;
  if (!isTypeReferenceNode(type) || !isIdentifier(type.typeName) || type.typeName.text !== "const") return undefined;
  if (!isArrayLiteralExpression(expression) || expression.elements.length === 0) return undefined;
  const parts: string[] = [];
  for (const el of expression.elements) {
    if (isStringLiteral(el) || isNoSubstitutionTemplateLiteral(el)) parts.push(JSON.stringify(el.text));
    else if (isNumericLiteral(el)) parts.push(el.text);
    else return undefined;
  }
  return [node.name.text, parts.join(" | ")];
}

function resolveTupleIndexedAccess(node: TypeNode, tuples: ReadonlyMap<string, string>): string | undefined {
  if (!isIndexedAccessTypeNode(node) || !isParenthesizedTypeNode(node.objectType)) return undefined;
  if (node.indexType.kind !== SyntaxKind.NumberKeyword) return undefined;
  const inner = node.objectType.type;
  if (!isTypeQueryNode(inner) || !isIdentifier(inner.exprName)) return undefined;
  return tuples.get(inner.exprName.text);
}

function collectFileValueMaps(sf: SourceFile): {
  tvVariants: Map<string, Map<string, string>>;
  tuples: Map<string, string>;
} {
  const tvVariants = new Map<string, Map<string, string>>();
  const tuples = new Map<string, string>();
  const visit = (node: Node): void => {
    if (isVariableDeclaration(node)) {
      const variants = collectTvVariants(node, sf);
      if (variants) tvVariants.set(variants[0], variants[1]);
      const tuple = collectConstTupleLiterals(node);
      if (tuple) tuples.set(tuple[0], tuple[1]);
    }
    node.forEachChild(visit);
  };
  visit(sf);
  return { tvVariants, tuples };
}

function formatAstTypeDecl(
  node: Node,
  sf: SourceFile,
  tvVariants?: ReadonlyMap<string, ReadonlyMap<string, string>>,
  tuples?: ReadonlyMap<string, string>,
  externalImports?: ReadonlyMap<string, ExternalImport>,
): string | undefined {
  if (isTypeAliasDeclaration(node)) {
    if (tvVariants && isIndexedAccessTypeNode(node.type)) {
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
  if (isInterfaceDeclaration(node)) {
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
  const dir = dirname(file);
  const nextFiles: string[] = [];
  withSourceFile(file, text, (sf) => {
    const { tvVariants, tuples } = collectFileValueMaps(sf);
    const externalImports = parseExternalImports(sf);
    for (const stmt of sf.statements) {
      if (isTypeAliasDeclaration(stmt) || isInterfaceDeclaration(stmt)) {
        const formatted = formatAstTypeDecl(stmt, sf, tvVariants, tuples, externalImports);
        if (formatted && !out.has(stmt.name.text)) out.set(stmt.name.text, formatted);
        continue;
      }
      if (!isImportDeclaration(stmt) || !isStringLiteral(stmt.moduleSpecifier)) continue;
      const spec = stmt.moduleSpecifier.text;
      if (!spec.startsWith(".")) continue;
      const base = resolve(dir, spec.replace(/\.js$/, ""));
      for (const candidate of [`${base}.ts`, `${base}.svelte.ts`, base]) {
        if (candidate.endsWith(".ts") && existsSync(candidate)) {
          nextFiles.push(candidate);
          break;
        }
      }
    }
  });
  for (const nextFile of nextFiles) addLocalDeclsFromFile(nextFile, out, seenFiles);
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

function variantKeyUnion(variantProp: ObjectLiteralElementLike, sf: SourceFile): [string, string] | undefined {
  if (!isPropertyAssignment(variantProp) || !isObjectLiteralExpression(variantProp.initializer)) return undefined;
  const keys = variantProp.initializer.properties
    .map((entry) => {
      if (!isPropertyAssignment(entry) && !isShorthandPropertyAssignment(entry)) return undefined;
      return isStringLiteral(entry.name) ? entry.name.text : entry.name.getText(sf);
    })
    .filter((key): key is string => key !== undefined);
  return keys.length > 0 ? [variantProp.name.getText(sf), keys.map((k) => JSON.stringify(k)).join(" | ")] : undefined;
}

function collectTvVariants(node: VariableDeclaration, sf: SourceFile): [string, Map<string, string>] | undefined {
  if (!isIdentifier(node.name) || !node.initializer || !isCallExpression(node.initializer)) return undefined;
  const callee = node.initializer.expression;
  const firstArg = node.initializer.arguments[0];
  if (!isIdentifier(callee) || callee.text !== "tv" || !firstArg || !isObjectLiteralExpression(firstArg))
    return undefined;
  const variantsProp = firstArg.properties.find(
    (prop): prop is PropertyAssignment =>
      isPropertyAssignment(prop) &&
      isIdentifier(prop.name) &&
      prop.name.text === "variants" &&
      isObjectLiteralExpression(prop.initializer),
  );
  if (!variantsProp || !isObjectLiteralExpression(variantsProp.initializer)) return undefined;
  const entries = variantsProp.initializer.properties
    .map((entry) => variantKeyUnion(entry, sf))
    .filter((entry): entry is [string, string] => entry !== undefined);
  return entries.length > 0 ? [node.name.text, new Map(entries)] : undefined;
}

function literalKeys(node: TypeNode | undefined): Set<string> {
  const keys = new Set<string>();
  if (!node) return keys;
  if (isLiteralTypeNode(node) && isStringLiteral(node.literal)) keys.add(node.literal.text);
  else if (isUnionTypeNode(node)) {
    for (const member of node.types) for (const key of literalKeys(member)) keys.add(key);
  }
  return keys;
}

function inferFromInit(
  init: Expression | undefined,
  sf: SourceFile,
): { type?: string; optional: boolean; default?: string } {
  if (!init) return { optional: false };
  if (isCallExpression(init) && init.expression.getText(sf) === "$bindable") {
    const arg = init.arguments[0];
    return arg ? { ...inferFromInit(arg, sf), optional: true } : { optional: true };
  }
  if (init.kind === SyntaxKind.TrueKeyword) return { type: "boolean", optional: true, default: "true" };
  if (init.kind === SyntaxKind.FalseKeyword) return { type: "boolean", optional: true, default: "false" };
  if (isStringLiteral(init) || isNoSubstitutionTemplateLiteral(init)) {
    const val = init.text.length <= MAX_DEFAULT_LEN ? JSON.stringify(init.text) : undefined;
    return val ? { type: "string", optional: true, default: val } : { type: "string", optional: true };
  }
  if (isNumericLiteral(init)) return { type: "number", optional: true, default: init.text };
  if (isArrayLiteralExpression(init)) return { type: "unknown[]", optional: true };
  if (isObjectLiteralExpression(init)) return { type: "Record<string, unknown>", optional: true };
  if (isArrowFunction(init)) return { type: "() => void", optional: true };
  return { optional: true };
}

type PropTypeEntry = { type: string; optional: boolean };
type PropTypeMap = Map<string, PropTypeEntry>;
type SvelteScriptContext = {
  sf: SourceFile;
  tvVariants: ReadonlyMap<string, ReadonlyMap<string, string>>;
  localTypes: ReadonlyMap<string, TypeNode>;
  coreExports: ReadonlyMap<string, ReadonlyMap<string, PropsRow>>;
  externalImports: ReadonlyMap<string, ExternalImport>;
};

function variantLookup(
  node: IndexedAccessTypeNode,
  tvVariants: ReadonlyMap<string, ReadonlyMap<string, string>>,
): string | undefined {
  const obj = node.objectType;
  if (!isTypeReferenceNode(obj) || !isIdentifier(obj.typeName) || obj.typeName.text !== "VariantProps")
    return undefined;
  const arg = obj.typeArguments?.[0];
  if (!arg || !isTypeQueryNode(arg) || !isIdentifier(arg.exprName)) return undefined;
  if (!isLiteralTypeNode(node.indexType) || !isStringLiteral(node.indexType.literal)) return undefined;
  return tvVariants.get(arg.exprName.text)?.get(node.indexType.literal.text);
}

function resolveTypeText(node: TypeNode, ctx: SvelteScriptContext): string {
  if (isIndexedAccessTypeNode(node)) {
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
  if (isTypeReferenceNode(node) && isIdentifier(node.typeName)) {
    const local = ctx.localTypes.get(node.typeName.text);
    if (local && (isIndexedAccessTypeNode(local) || isUnionTypeNode(local) || isLiteralTypeNode(local)))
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

function extractTypeLiteralProps(node: TypeLiteralNode, out: PropTypeMap, ctx: SvelteScriptContext): void {
  for (const member of node.members) {
    if (!isPropertySignatureDeclaration(member) || !member.type) continue;
    const propName = isStringLiteral(member.name) ? member.name.text : member.name.getText(ctx.sf);
    mergePropEntry(out, propName, {
      type: resolveTypeText(member.type, ctx),
      optional: member.postfixToken?.kind === SyntaxKind.QuestionToken,
    });
  }
}

function extractUtilityTypeRef(
  name: string,
  node: TypeReferenceNode,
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
  node: TypeReferenceNode,
  out: PropTypeMap,
  ctx: SvelteScriptContext,
  seen: Set<string>,
): void {
  if (!isIdentifier(node.typeName)) return;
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
  node: TypeNode | undefined,
  out: PropTypeMap,
  ctx: SvelteScriptContext,
  seen = new Set<string>(),
): void {
  if (!node) return;
  if (isParenthesizedTypeNode(node)) {
    extractPropMap(node.type, out, ctx, seen);
    return;
  }
  if (isIntersectionTypeNode(node) || isUnionTypeNode(node)) {
    for (const member of node.types) extractPropMap(member, out, ctx, seen);
    return;
  }
  if (isTypeLiteralNode(node)) {
    extractTypeLiteralProps(node, out, ctx);
    return;
  }
  if (isTypeReferenceNode(node)) extractTypeRefProps(node, out, ctx, seen);
}

function bindingPropName(element: BindingElement, sf: SourceFile): string {
  if (element.propertyName) {
    return isStringLiteral(element.propertyName) ? element.propertyName.text : element.propertyName.getText(sf);
  }
  return element.name?.getText(sf) ?? "";
}

function bindingPropRow(
  element: BindingElement,
  typeMap: ReadonlyMap<string, PropTypeEntry>,
  sf: SourceFile,
): PropsRow | undefined {
  if (element.dotDotDotToken) return undefined;
  const propName = bindingPropName(element, sf);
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

function isPropsDeclaration(node: Node, sf: SourceFile): node is VariableDeclaration {
  return (
    isVariableDeclaration(node) &&
    node.initializer !== undefined &&
    isCallExpression(node.initializer) &&
    node.initializer.expression.getText(sf) === "$props" &&
    isObjectBindingPattern(node.name)
  );
}

function shouldUpgradePropType(current: string, candidate: string): boolean {
  if (current === "unknown") return true;
  if (current === "string" && candidate !== "string") return true;
  return current.includes("Primitive.") || current.includes("VariantProps<");
}

function mergeExternalRestProps(
  rows: PropsRow[],
  typeNode: TypeNode | undefined,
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
  return withSourceFile(file, scripts, (sf) => {
    const { tvVariants } = collectFileValueMaps(sf);
    const externalImports = parseExternalImports(sf);
    const localTypes = new Map<string, TypeNode>();

    const collectDecls = (node: Node): void => {
      if (isTypeAliasDeclaration(node)) localTypes.set(node.name.text, node.type);
      node.forEachChild(collectDecls);
    };
    collectDecls(sf);

    const ctx: SvelteScriptContext = { sf, tvVariants, localTypes, coreExports, externalImports };
    const rows: PropsRow[] = [];
    const visitProps = (node: Node): void => {
      if (isPropsDeclaration(node, sf) && isObjectBindingPattern(node.name)) {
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
      node.forEachChild(visitProps);
    };
    visitProps(sf);
    return rows;
  });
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
