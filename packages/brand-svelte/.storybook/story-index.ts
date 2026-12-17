import { readFile } from "node:fs/promises";
import { experimental_indexers } from "@storybook/addon-svelte-csf/preset";
import { combineTags, storyNameFromExport, toId } from "storybook/internal/csf";
import type { Indexer, Options } from "storybook/internal/types";
import { parse } from "svelte/compiler";

async function pinnedId(filename: string): Promise<string> {
  const { module } = parse(await readFile(filename, "utf8"), { modern: true });
  const declarations = module?.content.body.flatMap((statement) =>
    statement.type === "VariableDeclaration" ? statement.declarations : [],
  );
  for (const { init } of declarations ?? []) {
    if (init?.type !== "CallExpression" || init.callee.type !== "Identifier" || init.callee.name !== "defineMeta")
      continue;
    const meta = init.arguments[0];
    if (meta?.type !== "ObjectExpression") continue;
    const id = meta.properties.find(
      (prop) => prop.type === "Property" && prop.key.type === "Identifier" && prop.key.name === "id",
    );
    if (id?.type !== "Property" || id.value.type !== "Literal") continue;
    const value = id.value.value;
    if (typeof value === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)) return value;
  }
  throw new Error(`${filename}: defineMeta needs a literal kebab-case id`);
}

export function pinStoryIds(indexer: Indexer): Indexer {
  if (!indexer.test.test("example.stories.svelte")) return indexer;
  return {
    test: indexer.test,
    async createIndex(filename, options) {
      const [entries, metaId] = await Promise.all([indexer.createIndex(filename, options), pinnedId(filename)]);
      return entries.map((entry) => ({ ...entry, metaId }));
    },
  };
}

async function svelteIndexer(): Promise<Indexer> {
  if (typeof experimental_indexers !== "function") throw new Error("Missing Svelte CSF preset");
  const [svelte] = (await experimental_indexers([], {} as Options)) ?? [];
  if (!svelte) throw new Error("Missing Svelte CSF indexer");
  return pinStoryIds(svelte);
}

export async function rosterStories(files: Iterable<string>, problems: string[]): Promise<Set<string>> {
  const indexer = await svelteIndexer();
  const ids = new Set<string>();
  for (const file of files) {
    if (!file.endsWith(".stories.svelte")) continue;
    const entries = await indexer.createIndex(file, { makeTitle: (title) => title ?? "" });
    const prefix = entries[0]?.metaId;
    if (!prefix || !entries[0]?.title) throw new Error(`${file}: expected a titled story with a pinned id`);
    for (const entry of entries) {
      const id = toId(prefix, storyNameFromExport(entry.exportName));
      if (ids.has(id)) problems.push(`${file}: duplicate story id ${id}`);
      if (!combineTags("test", ...(entry.tags ?? [])).includes("test"))
        problems.push(`${file}: ${id} must stay testable, use !dev to hide it from the sidebar`);
      ids.add(id);
    }
  }
  return ids;
}
