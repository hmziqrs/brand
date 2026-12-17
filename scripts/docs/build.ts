import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph } from "../registry-lib.ts";
import {
  docsPages,
  docsProblems,
  FAMILIES,
  PIECES,
  registryData,
  type PropsTable,
  type Snippets,
} from "../../packages/brand-roster/docs.ts";
import { CORE_PROPS_FILE, propsTable } from "./props.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const svelteRoot = join(root, "packages/brand-svelte/src/lib");
const demosRoot = join(root, "apps/site/src/demos");
const propsPath = join(root, "apps/site/src/data/props.json");
const registryPath = join(root, "packages/brand-roster/registry.json");
const checkOnly = process.argv.includes("--check");

const isReal = (value: string | undefined): value is string =>
  value !== undefined && value !== "" && value !== "not yet";

const svelteExports = (): Set<string> => {
  const barrel = readFileSync(join(svelteRoot, "index.ts"), "utf8");
  return new Set(
    [...barrel.matchAll(/^export \{ (?:default as )?(\w+) \}/gm)].flatMap((match) => (match[1] ? [match[1]] : [])),
  );
};

const sortedKeys = <T>(record: Record<string, T>): Record<string, T> =>
  Object.fromEntries(
    Object.keys(record)
      .sort()
      .map((key) => [key, record[key] as T]),
  );

function composesFor(): Record<string, string[]> {
  const graph = buildGraph(svelteRoot, { codeExtensions: [".svelte", ".ts", ".js"] });
  const owner = new Map<string, string>();
  for (const piece of PIECES) {
    if (!isReal(piece.svelteFile)) continue;
    const file = join(svelteRoot, piece.svelteFile);
    if (!owner.has(file)) owner.set(file, piece.name);
  }
  const composes: Record<string, string[]> = {};
  for (const piece of PIECES) {
    const start = isReal(piece.svelteFile) ? join(svelteRoot, piece.svelteFile) : undefined;
    composes[piece.name] = start && graph.has(start) ? composedBy(graph, owner, start, piece.name) : [];
  }
  return sortedKeys(composes);
}

function composedBy(
  graph: ReturnType<typeof buildGraph>,
  owner: ReadonlyMap<string, string>,
  start: string,
  self: string,
): string[] {
  const found = new Set<string>();
  const seen = new Set<string>([start]);
  const queue = [start];
  for (const current of queue) {
    for (const next of graph.get(current)?.kitImports ?? []) {
      if (seen.has(next)) continue;
      seen.add(next);
      const other = owner.get(next);
      if (other === undefined) queue.push(next);
      else if (other !== self) found.add(other);
    }
  }
  return [...found].sort();
}

function snippetsFor(): Snippets {
  const snippets: Snippets = {};
  for (const page of docsPages()) {
    const dir = join(demosRoot, page.slug);
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).sort()) {
      if (file === "islands.astro") continue;
      const match = /^(.+)\.(svelte|astro)$/.exec(file);
      if (!match) continue;
      const [, demo = "", kind = ""] = match;
      const key = `${page.slug}/${demo}`;
      const current = snippets[key] ?? {};
      snippets[key] = { ...current, [kind]: readFileSync(join(dir, file), "utf8") };
    }
  }
  return sortedKeys(snippets);
}

function propsFor(): PropsTable {
  const names = [...PIECES.map((piece) => piece.props), ...FAMILIES.map((family) => family.props)].filter(
    (name): name is string => name !== undefined,
  );
  const { table, missing } = propsTable(names, CORE_PROPS_FILE);
  for (const name of missing) console.warn(`warning: props type ${name} is not exported from brand-core props`);
  return sortedKeys(table);
}

const pascal = (name: string): string =>
  name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

const islandsSource = (folder: string): string => {
  const demos = readdirSync(join(demosRoot, folder))
    .filter((file) => file.endsWith(".svelte"))
    .map((file) => basename(file, ".svelte"))
    .sort();
  const imports = demos.map((demo) => `import ${pascal(demo)}Island from "./${demo}.svelte";`);
  const head = demos.length > 0 ? [...imports, "const { demo } = Astro.props;"] : [];
  const body = demos.map((demo) => `{demo === "${demo}" && <${pascal(demo)}Island client:visible />}`);
  return `---\n${head.map((line) => `${line}\n`).join("")}---\n${body.map((line) => `${line}\n`).join("")}`;
};

const islandsOutputs = (): { path: string; text: string }[] =>
  readdirSync(demosRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({
      path: join(demosRoot, entry.name, "islands.astro"),
      text: islandsSource(entry.name),
    }))
    .sort((a, b) => a.path.localeCompare(b.path));

const outputs = (): { path: string; text: string }[] => {
  const props = propsFor();
  const composes = composesFor();
  const snippets = snippetsFor();
  const registry = registryData(composes, props, snippets, svelteExports());
  return [
    { path: propsPath, text: JSON.stringify(props, null, 2) + "\n" },
    { path: registryPath, text: JSON.stringify(registry, null, 2) + "\n" },
    ...islandsOutputs(),
  ];
};

const written = outputs();
const stale = written.filter(({ path, text }) => !existsSync(path) || readFileSync(path, "utf8") !== text);

for (const problem of docsProblems()) console.warn(`warning: ${problem}`);

if (checkOnly) {
  if (stale.length > 0) {
    for (const { path } of stale) console.error(`${relative(root, path)} is out of date: run bun run docs:generate`);
    process.exit(1);
  }
  console.log("docs data is up to date.");
} else {
  for (const { path, text } of written) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    console.log(`wrote ${relative(root, path)}`);
  }
  console.log(`docs: ${docsPages().length} pages, ${PIECES.length} pieces, ${FAMILIES.length} families.`);
}
