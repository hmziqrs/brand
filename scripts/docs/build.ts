import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph } from "../registry-lib.ts";
import {
  BLOCK_GROUPS,
  cliRegistryData,
  docsPages,
  docsProblems,
  FAMILIES,
  llmsIndex,
  PIECES,
  registryData,
  type KitExports,
  type PropsTable,
  type Snippets,
} from "../../packages/brand-roster/docs.ts";
import { CORE_PROPS_FILE, propsTable } from "./props.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const svelteRoot = join(root, "packages/brand-svelte/src/lib");
const demosRoot = join(root, "apps/site/src/demos");
const propsPath = join(root, "apps/site/src/data/props.json");
const registryPath = join(root, "packages/brand-roster/registry.json");
const cliRegistryPath = join(root, "packages/brand-roster/cli-registry.json");
const piecesSchemaPath = join(root, "packages/brand-roster/pieces.schema.json");
const llmsPath = join(root, "apps/site/src/data/llms.txt");
const checkOnly = process.argv.includes("--check");

const isReal = (value: string | undefined): value is string =>
  value !== undefined && value !== "" && value !== "not yet";

const indexExportNames = (source: string): Set<string> => {
  const block = /export \{([^}]*)\}/.exec(source)?.[1] ?? "";
  return new Set(
    block
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item !== "")
      .map((item) => item.split(/\s+as\s+/).pop() ?? item),
  );
};

const kitExports = (): KitExports => {
  const uiRoot = join(svelteRoot, "ui");
  const subpaths = new Map<string, ReadonlySet<string>>(
    readdirSync(uiRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(join(uiRoot, entry.name, "index.ts")))
      .map((entry): [string, ReadonlySet<string>] => [
        `ui/${entry.name}`,
        indexExportNames(readFileSync(join(uiRoot, entry.name, "index.ts"), "utf8")),
      ]),
  );
  const astroRoot = join(root, "packages/brand-astro/src");
  return {
    subpaths,
    svelteFile: (path) => existsSync(join(svelteRoot, path)),
    astroFile: (path) => existsSync(join(astroRoot, path)),
  };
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
      if (file === "islands.astro" || file === "islands.svelte") continue;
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

const demoNames = (folder: string): string[] =>
  readdirSync(join(demosRoot, folder))
    .filter((file) => file.endsWith(".svelte") && file !== "islands.svelte")
    .map((file) => basename(file, ".svelte"))
    .sort();

const islandsSvelteSource = (folder: string): string => {
  const demos = demoNames(folder);
  const imports = demos.map((demo) => `\timport ${pascal(demo)}Demo from "./${demo}.svelte";`);
  const entries = demos.map((demo) => `\t\t${JSON.stringify(demo)}: ${pascal(demo)}Demo,`);
  return [
    '<script lang="ts">',
    '\timport { BitsConfig } from "bits-ui";',
    '\timport type { Component } from "svelte";',
    ...imports,
    "",
    "\tconst demos: Partial<Record<string, Component>> = {",
    ...entries,
    "\t};",
    "",
    "\tlet { demo }: { demo: string } = $props();",
    "\tlet portalTo = $state<HTMLElement>();",
    "\tconst Demo = $derived(demos[demo]);",
    "</script>",
    "",
    '<div bind:this={portalTo} data-portal-target class="contents"></div>',
    "<BitsConfig defaultPortalTo={portalTo}>",
    "\t{#if Demo}",
    "\t\t<Demo />",
    "\t{/if}",
    "</BitsConfig>",
    "",
  ].join("\n");
};

const islandsAstroSource = (): string =>
  [
    "---",
    'import Islands from "./islands.svelte";',
    "const { demo } = Astro.props;",
    "---",
    "<Islands demo={demo} client:visible />",
    "",
  ].join("\n");

const islandsOutputs = (): { path: string; text: string }[] =>
  readdirSync(demosRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => [
      { path: join(demosRoot, entry.name, "islands.astro"), text: islandsAstroSource() },
      { path: join(demosRoot, entry.name, "islands.svelte"), text: islandsSvelteSource(entry.name) },
    ])
    .sort((a, b) => a.path.localeCompare(b.path));

const hasIndexDemo = (slug: string): boolean =>
  existsSync(join(demosRoot, slug, "index.astro")) || existsSync(join(demosRoot, slug, "index.svelte"));

const isBuiltDocsPage = (page: { slug: string; href: string }): boolean =>
  !page.href.startsWith("/docs/components/") || hasIndexDemo(page.slug);

const demoFileExists = (slug: string, name: string): boolean =>
  existsSync(join(demosRoot, slug, `${name}.astro`)) || existsSync(join(demosRoot, slug, `${name}.svelte`));

const sectionDemoProblems = (): string[] =>
  docsPages().flatMap((page) => {
    if (page.kind === "guide") return [];
    const indexProblems = demoFileExists(page.slug, "index")
      ? []
      : [`${page.slug} page has no index demo apps/site/src/demos/${page.slug}/index.astro or .svelte`];
    const sectionProblems = page.sections.flatMap((section) =>
      demoFileExists(page.slug, section.id)
        ? []
        : [
            `${page.slug} section ${section.id} has no demo apps/site/src/demos/${page.slug}/${section.id}.astro or .svelte`,
          ],
    );
    return [...indexProblems, ...sectionProblems];
  });

const variantDemoProblems = (): string[] =>
  FAMILIES.flatMap((family) => {
    const slug = /^\/docs\/components\/([a-z0-9-]+)\//.exec(family.docs)?.[1];
    if (slug === undefined) return [];
    return Object.keys(family.variants).flatMap((variant) =>
      ["svelte", "astro"].flatMap((kind) =>
        existsSync(join(demosRoot, slug, `${variant}.${kind}`))
          ? []
          : [`${family.family} variant ${variant} has no demo apps/site/src/demos/${slug}/${variant}.${kind}`],
      ),
    );
  });

const piecesSchemaText = (): string => {
  const ids = FAMILIES.map((family) => family.family).sort();
  const indent = " ".repeat(10);
  const list = ids.map((id) => `${indent}  ${JSON.stringify(id)}`).join(",\n");
  return readFileSync(piecesSchemaPath, "utf8").replace(
    /("family": \{\n\s*"description": "[^"\n]*",\n\s*"enum": )\[[^\]]*\]/,
    (_, head: string) => `${head}[\n${list}\n${indent}]`,
  );
};

const blockRegistryOutputs = (registry: ReturnType<typeof registryData>): { path: string; text: string }[] => {
  const blockNames = new Set(BLOCK_GROUPS.flatMap((group) => group.pieces));
  const byName = new Map(registry.pieces.map((piece) => [piece.name, piece] as const));
  const astroImports: string[] = [];
  const astroEntries: string[] = [];
  const svelteImports: string[] = [];
  const svelteEntries: string[] = [];
  for (const name of [...blockNames].sort()) {
    const piece = byName.get(name);
    if (piece?.astro?.file) {
      astroImports.push(`import ${name} from "@hmziqrs/brand-astro/${piece.astro.file}";`);
      astroEntries.push(`  ${name},`);
    }
    if (
      piece?.svelte?.file &&
      (piece.svelte.file.startsWith("components/") || piece.svelte.file.startsWith("blocks/"))
    ) {
      svelteImports.push(`import ${name} from "@hmziqrs/brand-svelte/${piece.svelte.file}";`);
      svelteEntries.push(`  ${name},`);
    }
  }
  const blocksDir = join(root, "apps/site/src/components/blocks");
  return [
    {
      path: join(blocksDir, "kit-astro.ts"),
      text: [
        ...astroImports,
        "",
        "export const astroBlocks: Record<string, unknown> = {",
        ...astroEntries,
        "};",
        "",
      ].join("\n"),
    },
    {
      path: join(blocksDir, "kit-svelte.ts"),
      text: [
        ...svelteImports,
        "",
        "export const svelteBlocks: Record<string, unknown> = {",
        ...svelteEntries,
        "};",
        "",
      ].join("\n"),
    },
  ];
};

const outputs = (): { path: string; text: string }[] => {
  const props = propsFor();
  const composes = composesFor();
  const snippets = snippetsFor();
  const kit = kitExports();
  const registry = registryData(composes, props, snippets, kit);
  const cliRegistry = cliRegistryData(composes, props, snippets, kit);
  return [
    { path: propsPath, text: JSON.stringify(props, null, 2) + "\n" },
    { path: registryPath, text: JSON.stringify(registry, null, 2) + "\n" },
    { path: cliRegistryPath, text: JSON.stringify(cliRegistry) + "\n" },
    { path: piecesSchemaPath, text: piecesSchemaText() },
    { path: llmsPath, text: llmsIndex(isBuiltDocsPage) },
    ...blockRegistryOutputs(registry),
    ...islandsOutputs(),
  ];
};

const written = outputs();
const stale = written.filter(({ path, text }) => !existsSync(path) || readFileSync(path, "utf8") !== text);

for (const problem of docsProblems()) console.warn(`warning: ${problem}`);

if (checkOnly) {
  const failures = [
    ...stale.map(({ path }) => `${relative(root, path)} is out of date: run bun run docs:generate`),
    ...variantDemoProblems(),
    ...sectionDemoProblems(),
  ];
  if (failures.length > 0) {
    for (const failure of failures) console.error(failure);
    process.exit(1);
  }
  console.log("docs data is up to date.");
} else {
  for (const { path, text } of stale) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    console.log(`wrote ${relative(root, path)}`);
  }
  console.log(`docs: ${docsPages().length} pages, ${PIECES.length} pieces, ${FAMILIES.length} families.`);
}
