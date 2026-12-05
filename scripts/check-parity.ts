// Fails when a scripts/pieces.json piece is missing from either kit (source, stories or gallery) or either registry.
// `not yet` pieces are skipped; pieces with a null story are checked by file only.
// `pending: "svelte" | "astro"` pieces exist in one kit only for now: the pending kit's side is skipped and counted.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { blankTemplateLiterals, stripBlockComments } from "./registry-lib.ts";

type Piece = {
  name: string;
  group: string;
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

const root = fileURLToPath(new URL("..", import.meta.url));
const roster: Piece[] = JSON.parse(readFileSync(join(root, "scripts/pieces.json"), "utf8")).pieces;
const NOT_YET = "not yet";

// Storybook id = sanitize(title) + "--" + sanitize(story name), as the built Storybooks serve it.
const sanitize = (text: string): string =>
  text
    .toLowerCase()
    .replace(/['‘’]/g, "")
    .replace(/[^a-z0-9]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/, "");

function* files(dir: string): Generator<string> {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else yield path;
  }
}

function astroAnchors(): Set<string> {
  const anchors = new Set<string>();
  for (const file of files(join(root, "boilerplates/astro-app/src/pages/kit"))) {
    if (!file.endsWith(".astro")) continue;
    for (const match of readFileSync(file, "utf8").matchAll(/\bid=\{?['"]piece-([\w-]+)['"]/g)) anchors.add(match[1]);
  }
  return anchors;
}

function registryItems(path: string): Set<string> {
  const file = join(root, path);
  if (!existsSync(file)) return new Set();
  const json: { items?: { name: string }[] } = JSON.parse(readFileSync(file, "utf8"));
  return new Set((json.items ?? []).map((item) => item.name));
}

const problems: string[] = [];

/** Meta title of a stories file: an inline literal, or a const passed to defineMeta by shorthand. */
function metaTitle(source: string): string | undefined {
  const inline = source.match(/\btitle:\s*['"](.+?)['"]/)?.[1];
  if (inline) return inline;
  const start = source.indexOf("defineMeta(");
  if (start === -1) return undefined;
  let depth = 0;
  for (let i = start + 10; i < source.length; i++) {
    if (source[i] === "(") depth++;
    else if (source[i] === ")") {
      depth--;
      if (!depth) {
        if (!/\btitle\s*[,}:]/.test(source.slice(start, i))) return undefined;
        return source.match(/\bconst\s+title\s*=\s*(['"])(.+?)\1/)?.[2];
      }
    }
  }
  return undefined;
}

function svelteStoryIds(): Set<string> {
  const ids = new Set<string>();
  for (const file of files(join(root, "packages/brand-svelte/src/lib"))) {
    if (!file.endsWith(".stories.svelte")) continue;
    const source = readFileSync(file, "utf8");
    const title = metaTitle(source);
    if (!title) {
      problems.push(`Svelte story file ${file.slice(root.length)} has no title, so it cannot belong to a roster piece`);
      continue;
    }
    for (const match of source.matchAll(/<Story\s[^>]*\bname=\{?['"](.+?)['"]/g)) {
      ids.add(`${sanitize(title)}--${sanitize(match[1])}`);
    }
  }
  return ids;
}

const svelteStories = svelteStoryIds();
const astroGallery = astroAnchors();
const svelteRegistry = registryItems("packages/brand-svelte/registry.json");
const astroRegistry = registryItems("packages/brand-astro/registry.json");

const propsDir = join(root, "packages/brand-core/src/props");
const propsSource = [join(root, "packages/brand-core/src/props.ts"), ...(existsSync(propsDir) ? readdirSync(propsDir).filter((f) => f.endsWith(".ts")).map((f) => join(propsDir, f)) : [])]
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");
for (const dir of ["packages/brand-astro/src/blocks/app", "boilerplates/astro-app/src/pages/app", "boilerplates/astro-app/src/components/app", "boilerplates/astro-app/src/lib/app", "boilerplates/astro-app/src/actions", "boilerplates/astro-app/src/pages/kit/app.astro"]) {
  if (existsSync(join(root, dir))) problems.push(`${dir}: the Astro kit has no app layer; app UI is Svelte-only (docs/kits.md, porting rule 8)`);
}
const seen = new Set<string>();
const pending = { svelte: 0, astro: 0 };
for (const piece of roster) {
  if (seen.has(piece.name)) problems.push(`${piece.name}: listed twice in the roster`);
  seen.add(piece.name);

  if (piece.group === "app" && (piece.astroFile ?? piece.svelteFile ?? "").startsWith("blocks/app/") && piece.astroItem !== NOT_YET) {
    problems.push(`${piece.name}: an app block cannot have an Astro twin; app UI is Svelte-only (docs/kits.md, porting rule 8)`);
  }
  const svNo = piece.svelteItem === NOT_YET;
  const asNo = piece.astroItem === NOT_YET;
  if (svNo !== asNo && !piece.pending && !piece.decision) {
    problems.push(`${piece.name}: in one kit only; add "pending" (port owed) or "decision" (on purpose)`);
  }
  if (piece.pending && piece.decision) problems.push(`${piece.name}: has both "pending" and "decision"; pick one`);
  if (svNo && asNo && piece.svelteFile?.endsWith(".stories.svelte") && piece.pattern !== true) {
    problems.push(`${piece.name}: svelteFile is a story; point it at the component or mark "pattern": true`);
  }
  if (piece.pattern === true) {
    if (!piece.svelteFile?.endsWith(".stories.svelte")) {
      problems.push(`${piece.name}: marked pattern but svelteFile is not a story`);
    } else {
      const base = basename(piece.svelteFile, ".stories.svelte");
      const component = join(dirname(piece.svelteFile), `${base}.svelte`);
      if (existsSync(join(root, "packages/brand-svelte/src/lib", component)) && !roster.some((other) => other !== piece && other.svelteFile === component)) {
        problems.push(`${piece.name}: marked pattern but ${base}.svelte exists next to its story`);
      }
    }
  }
  const stock = piece.svelteFile.startsWith("ui/") && (piece.astroFile ?? "").startsWith("starwind/");
  if (!piece.props && !svNo && !asNo && !stock) {
    problems.push(`${piece.name}: a piece in both kits needs a shared props type in @hmziq/brand-core/props ("props" in the roster)`);
  }
  if (piece.props) {
    if (svNo || asNo) problems.push(`${piece.name}: a props contract needs both twins`);
    if (!new RegExp(`export type ${piece.props}\\b`).test(propsSource)) {
      problems.push(`${piece.name}: ${piece.props} is not exported from packages/brand-core/src/props.ts or src/props/`);
    }
    const svelteTwin = join(root, "packages/brand-svelte/src/lib", piece.svelteFile);
    const astroTwin = join(root, "packages/brand-astro/src", piece.astroFile ?? piece.svelteFile.replace(/\.svelte$/, ".astro"));
    for (const [kit, path] of [
      ["Svelte", svelteTwin],
      ["Astro", astroTwin],
    ] as const) {
      const src = existsSync(path) ? readFileSync(path, "utf8") : "";
      if (!new RegExp(`\\b${piece.props}\\b`).test(src) || !src.includes("@hmziq/brand-core/props")) {
        problems.push(`${piece.name}: ${kit} twin does not use ${piece.props} from @hmziq/brand-core/props`);
      }
    }
  }

  // `not yet` pieces list every field as "not yet"; nothing to check. A piece pending in Svelte has no Svelte file yet.
  if (piece.svelteFile === NOT_YET && piece.pending !== "svelte") continue;
  if (piece.pending) pending[piece.pending]++;
  const svelteSide = piece.pending !== "svelte" && !(piece.decision && svNo);
  const astroSide = piece.pending !== "astro" && !(piece.decision && asNo);

  if (svelteSide) {
    const file = join(root, "packages/brand-svelte/src/lib", piece.svelteFile ?? "");
    if (!piece.svelteFile || !existsSync(file)) {
      problems.push(`${piece.name}: missing from the Svelte kit (${piece.svelteFile ?? "no file recorded"})`);
    }
    if (piece.svelte && piece.svelte !== NOT_YET && !svelteStories.has(piece.svelte)) {
      problems.push(`${piece.name}: no Svelte story ${piece.svelte}`);
    }
    if (piece.svelteItem && piece.svelteItem !== NOT_YET && !svelteRegistry.has(piece.svelteItem)) {
      problems.push(`${piece.name}: no Svelte registry item ${piece.svelteItem}`);
    }
  } else if (!piece.astroFile || piece.astroFile === NOT_YET) {
    problems.push(`${piece.name}: pending in Svelte, so it needs its Astro file in astroFile`);
  }

  if (astroSide) {
    // Astro file: `astroFile` when recorded, else the Svelte path with its extension swapped. Stories have no Astro twin.
    const astroFile = piece.astroFile ?? piece.svelteFile?.replace(/\.svelte$/, ".astro");
    if (astroFile && astroFile !== NOT_YET && !astroFile.endsWith(".stories.astro") && !existsSync(join(root, "packages/brand-astro/src", astroFile))) {
      problems.push(`${piece.name}: missing from the Astro kit (${astroFile})`);
    }
    if (piece.astro && piece.astro !== NOT_YET && !astroGallery.has(piece.astro.replace(/^piece-/, ""))) {
      problems.push(`${piece.name}: no Astro gallery anchor ${piece.astro}`);
    }
    if (piece.astroItem && piece.astroItem !== NOT_YET && !astroRegistry.has(piece.astroItem)) {
      problems.push(`${piece.name}: no Astro registry item ${piece.astroItem}`);
    }
  }
}

// Reverse direction: every shipped story belongs to a roster piece.
const rosterTitles = new Set(roster.filter((p) => p.svelte && p.svelte !== NOT_YET).map((p) => p.svelte.split("--")[0]));
for (const id of svelteStories) {
  if (!rosterTitles.has(id.split("--")[0])) problems.push(`Svelte story ${id} is not in the roster`);
}

// Same for Astro gallery anchors (`piece-…`): a stray or renamed anchor fails.
const rosterAnchors = new Set(roster.filter((p) => p.astro && p.astro !== NOT_YET).map((p) => p.astro.replace(/^piece-/, "")));
for (const anchor of astroGallery) {
  if (!rosterAnchors.has(anchor)) problems.push(`Astro gallery anchor ${anchor} is not in the roster`);
}

// Kit imports: `#brand/<path under packages/brand-astro/src>` with an explicit extension, never the old `$brand` alias.
// `@hmziq/brand-astro/<path>` (a consumer importing the package directly) needs the extension too: exports map files, not folders.
const IMPORT_ROOTS = ["packages/brand-astro/src", "boilerplates/astro-app/src", "apps/site/src"];
const IMPORT_FILES = /\.(astro|ts|tsx|js|mjs|mts|css|md|mdx)$/;
const importPattern =
  /(?:import|export)[^'"`]*from\s*["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)|@import\s+["']([^"']+)["']|@plugin\s+["']([^"']+)["']|(?<![@\w])import\s+["']([^"']+)["']/g;
for (const dir of IMPORT_ROOTS) {
  for (const file of files(join(root, dir))) {
    if (!IMPORT_FILES.test(file) || file.includes("/node_modules/")) continue;
    const raw = readFileSync(file, "utf8");
    if (!raw.includes("brand")) continue;
    const source = blankTemplateLiterals(stripBlockComments(raw));
    const where = file.slice(root.length);
    for (const match of source.matchAll(importPattern)) {
      const spec = match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[5];
      if (!spec) continue;
      if (spec.startsWith("$brand")) {
        problems.push(`${where}: imports "${spec}"; use "#brand/<path with extension>" (bun scripts/codemods/brand-imports.ts --root ${dir})`);
        continue;
      }
      const kit = spec.startsWith("#brand/") || (spec.startsWith("@hmziq/brand-astro/") && !spec.startsWith("@hmziq/brand-astro/integration"));
      const last = spec.split("?")[0].split("/").pop() ?? "";
      if (kit && !/\.[a-z0-9]+$/i.test(last)) problems.push(`${where}: imports "${spec}" without a file extension`);
    }
  }
}

const byGroup: Record<string, number> = {};
for (const piece of roster) byGroup[piece.group] = (byGroup[piece.group] ?? 0) + 1;

if (problems.length) {
  console.error("Pieces out of step between the roster and the kits:");
  for (const p of problems) console.error("  " + p);
  process.exit(1);
}
console.log(
  `Every piece is in step: ${roster.length} pieces (${Object.entries(byGroup)
    .map(([group, count]) => `${count} ${group}`)
    .join(", ")}), ${svelteStories.size} Svelte stories.`,
);
if (pending.svelte || pending.astro) {
  console.log(`Pending: ${pending.svelte} Astro-only (Svelte side skipped), ${pending.astro} Svelte-only (Astro side skipped).`);
}
const decided = roster.filter((p) => p.decision).length;
const patterns = roster.filter((p) => p.pattern === true).length;
const withProps = roster.filter((p) => p.props).length;
const shared = roster.filter((p) => p.svelteItem !== NOT_YET && p.astroItem !== NOT_YET).length;
console.log(
  `Roster: ${roster.length} pieces: ${shared} shared, ${pending.astro} pending astro, ${pending.svelte} pending svelte, ${decided} decided, ${patterns} patterns, ${withProps} with props.`,
);
