import { resolve } from "node:path";
import ts from "typescript";
import type { PropsRow, PropsTable } from "../../packages/brand-roster/docs.ts";

export type PropsExtract = { table: PropsTable; missing: string[] };

const UNDEFINED_SUFFIX = / \| undefined$/;

export function propsTable(typeNames: readonly string[], file: string): PropsExtract {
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

  const table: PropsTable = {};
  const missing: string[] = [];
  for (const name of [...new Set(typeNames)].sort()) {
    const exportSymbol = exported.get(name);
    if (!exportSymbol) {
      missing.push(name);
      continue;
    }
    const symbol = exportSymbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exportSymbol) : exportSymbol;
    const type = checker.getDeclaredTypeOfSymbol(symbol);
    table[name] = type.getProperties().map((prop): PropsRow => rowFor(checker, prop));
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

export const CORE_PROPS_FILE = resolve(import.meta.dirname, "../../packages/brand-core/src/props.ts");
