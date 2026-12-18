import { parseArgs } from "node:util";
import { usageError, type Command } from "./command.ts";
import { parseFramework, type Framework } from "./framework.ts";
import {
  docsUrl,
  familyById,
  pageForDocs,
  pageForSlug,
  pieceNamed,
  primitiveOf,
  registry,
  type CliPieceDetail,
  type Family,
  type KitSlots,
  type Page,
  type Piece,
} from "./registry.ts";

export const showUsage = `Usage: hmziq-brand show <Name...> [options]

Prints docs for one or more components, family ids or page slugs as markdown.
Names match without regard to case. Shared pages default to the requested
piece; pass --full for the whole page.

Options:
  --framework <svelte|astro|all>  filter imports to one framework (auto-detected)
  --compact                       omit sections prose and Docs URL footer
  --props                         print only Import, Props, Component props, Slots and Types
  --full                          print the full parent docs page even for a secondary piece
  --section <name>                print only one markdown section (e.g. props, slots, recipes)
  --json                          print compact JSON
  -h, --help                      show this

Exit 1 when no component matches or it has no docs.`;

type ResolvedTarget =
  | { kind: "piece"; piece: Piece; page?: Page }
  | { kind: "page"; page: Page }
  | { kind: "missing"; query: string; piece?: Piece };

const PASCAL_REF = /\b[A-Z][A-Za-z0-9_]*\b/g;
const COMPACT_DROP_SECTIONS = new Set(["sections", "replaces"]);
const PROPS_KEEP_SECTIONS = new Set(["props", "component props", "slots", "types"]);

function resolveTarget(name: string): ResolvedTarget {
  const piece = pieceNamed(name);
  if (piece) {
    const page = piece.docs ? pageForDocs(piece.docs) : undefined;
    const hasView = page !== undefined || hasPieceView(piece);
    return hasView ? { kind: "piece", piece, page } : { kind: "missing", query: name, piece };
  }
  const family = familyById(name);
  if (family) {
    const primitive = primitiveOf(family);
    if (primitive) {
      const page = primitive.docs ? pageForDocs(primitive.docs) : undefined;
      if (page !== undefined || hasPieceView(primitive)) return { kind: "piece", piece: primitive, page };
    }
  }
  const slugPage = pageForSlug(name);
  if (slugPage) return { kind: "page", page: slugPage };
  return { kind: "missing", query: name };
}

function hasPieceView(piece: Piece): boolean {
  if (piece.role === "internal" || piece.role === "deprecated") return false;
  return (
    Boolean(piece.svelte?.import) || Boolean(piece.astro?.import) || registry.pieceDetails?.[piece.name] !== undefined
  );
}

function isPrimaryPiece(piece: Piece, page: Page): boolean {
  if (page.slug.toLowerCase() === piece.name.toLowerCase()) return true;
  const family = registry.families.find((item) => item.docs !== null && pageForDocs(item.docs)?.href === page.href);
  if (family) return family.primitive.toLowerCase() === piece.name.toLowerCase();
  const importLine = page.md.split(/\r?\n/).find((line) => line.startsWith("Import:")) ?? "";
  const svelte = piece.svelte?.import;
  const astro = piece.astro?.import;
  if (svelte !== null && svelte !== undefined && importLine.includes(svelte)) return true;
  return astro !== null && astro !== undefined && importLine.includes(astro);
}

function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        (row[j] ?? 0) + 1,
        (next[j - 1] ?? 0) + 1,
        (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

export function closestNames(name: string, count = 3): string[] {
  const wanted = name.toLowerCase();
  const seen = new Set<string>();
  const names = [
    ...registry.pieces.map((piece) => piece.name),
    ...registry.families.map((family) => family.family),
    ...registry.pages.map((page) => page.slug),
  ].filter((candidate) => {
    const key = candidate.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return names
    .map((candidate) => ({ candidate, distance: editDistance(wanted, candidate.toLowerCase()) }))
    .sort((a, b) => a.distance - b.distance || a.candidate.localeCompare(b.candidate))
    .slice(0, count)
    .map((entry) => entry.candidate);
}

function filterImportLine(line: string, framework: Exclude<Framework, "all">): string {
  const rest = line.slice("Import:".length).trim();
  if (rest === "not yet (no kit file)") return line;
  const parts = rest.split(/\s+·\s+/);
  const matching = parts.filter((part) => new RegExp(`^${framework}\\s+`, "i").test(part));
  if (matching.length > 0) return `Import: ${matching.join(" · ")}`;
  const other = framework === "astro" ? "Svelte only" : "Astro only";
  if (parts.some((part) => part.toLowerCase() === other.toLowerCase())) return `Import: ${other}`;
  return `Import: not available for ${framework}`;
}

function stripOtherFrameworkNote(line: string, other: string): string {
  const pattern = new RegExp(`\\s*\\((?:${other}:[^;)]*|(?:svelte|astro):[^;)]*;\\s*${other}:[^)]*)\\)`, "gi");
  let next = line.replace(pattern, (match) => {
    const inner = match.trim().slice(1, -1);
    const keep = inner
      .split(";")
      .map((part) => part.trim())
      .filter((part) => !new RegExp(`^${other}:`, "i").test(part));
    return keep.length > 0 ? ` (${keep.join("; ")})` : "";
  });
  next = next.replace(new RegExp(`\\(${other}:[^;)]*;\\s*`, "gi"), "(");
  return next;
}

function filterMarkdown(md: string, framework: Framework): string {
  if (framework === "all") return md;
  const other = framework === "astro" ? "svelte" : "astro";
  const otherHeading = new RegExp(`^###\\s+${other}\\b`, "i");
  const sameHeading = new RegExp(`^###\\s+${framework}\\b`, "i");
  const otherBullet = new RegExp(`^[-*]\\s+(?:${other}\\b[:\\s]|\\w+\\s+\\(${other}\\):)`, "i");
  const lines = md.split(/\r?\n/);
  const out: string[] = [];
  let inParts = false;
  let skippingSub = false;
  for (const line of lines) {
    if (/^##\s+/.test(line)) {
      inParts = /^##\s+(?:Parts|Slots)\b/i.test(line);
      skippingSub = false;
    } else if (inParts && /^###\s+/.test(line)) {
      if (otherHeading.test(line)) {
        skippingSub = true;
        continue;
      }
      if (sameHeading.test(line)) skippingSub = false;
    }
    if (skippingSub) continue;
    if (inParts && otherBullet.test(line)) continue;
    if (line.startsWith("Import:")) {
      out.push(filterImportLine(line, framework));
      continue;
    }
    out.push(inParts ? stripOtherFrameworkNote(line, other) : line);
  }
  return out.join(md.includes("\r\n") ? "\r\n" : "\n");
}

function collectReferencedTypes(text: string): string[] {
  const available = registry.types;
  if (!available) return [];
  const found = new Set<string>();
  const queue: string[] = [];
  const addFrom = (chunk: string) => {
    for (const match of chunk.matchAll(PASCAL_REF)) {
      const name = match[0];
      if (!found.has(name) && Object.hasOwn(available, name)) {
        found.add(name);
        queue.push(name);
      }
    }
  };
  addFrom(text);
  for (let i = 0; i < queue.length; i++) {
    const key = queue[i];
    if (key && available[key]) addFrom(available[key]);
  }
  return [...found].sort().map((name) => `- ${name}: ${available[name]}`);
}

function formatPieceImport(piece: Piece, framework: Framework): string | undefined {
  const parts: string[] = [];
  const svelte = framework === "astro" ? null : (piece.svelte?.import ?? null);
  const astro = framework === "svelte" ? null : (piece.astro?.import ?? null);
  if (svelte) parts.push(`svelte \`${svelte}\``);
  if (astro) parts.push(`astro \`${astro}\``);
  else if (framework === "all" && svelte) parts.push("Svelte only");
  if (parts.length === 0) return undefined;
  return `Import: ${parts.join(" · ")}`;
}

function formatSlots(slots: KitSlots, framework: Framework): string[] {
  const sv = framework === "astro" ? [] : (slots.svelte ?? []);
  const as = framework === "svelte" ? [] : (slots.astro ?? []);
  if (sv.length === 0 && as.length === 0) return [];
  if (sv.length === 0) return [`- ${as.join(", ")}`];
  if (as.length === 0 || sv.join(",") === as.join(",")) return [`- ${sv.join(", ")}`];
  return [`- svelte: ${sv.join(", ")}`, `- astro: ${as.join(", ")}`];
}

function formatExample(detail: CliPieceDetail | undefined, framework: Framework): string[] {
  const example = detail?.example;
  if (!example) return [];
  const out: string[] = [];
  if (framework !== "astro" && example.svelte) out.push(`\`\`\`svelte\n${example.svelte}\n\`\`\``);
  if (framework !== "svelte" && example.astro) out.push(`\`\`\`astro\n${example.astro}\n\`\`\``);
  return out;
}

function familyForPiece(piece: Piece): Family | undefined {
  return piece.family ? familyById(piece.family) : undefined;
}

function formatParts(detail: CliPieceDetail | undefined, framework: Framework): string | undefined {
  const parts = detail?.parts;
  if (!parts) return undefined;
  const lines: string[] = [];
  if (framework !== "astro" && parts.svelte?.length) lines.push(`- svelte: ${parts.svelte.join(", ")}`);
  if (framework !== "svelte" && parts.astro?.length) lines.push(`- astro: ${parts.astro.join(", ")}`);
  return lines.length > 0 ? `## Parts\n\n${lines.join("\n")}` : undefined;
}

function piecePropsBlocks(detail: CliPieceDetail | undefined): string[] {
  if (!detail?.props?.length) return [];
  const propsText = `- ${detail.props.join(", ")}`;
  const typeLines = collectReferencedTypes(propsText);
  return typeLines.length > 0
    ? [`## Props\n\n${propsText}`, `## Types\n\n${typeLines.join("\n")}`]
    : [`## Props\n\n${propsText}`];
}

function renderPieceMarkdown(piece: Piece, framework: Framework): string {
  const detail = registry.pieceDetails?.[piece.name];
  const family = familyForPiece(piece);
  const blocks: string[] = [`# ${piece.name}`];
  if (piece.visual) blocks.push(piece.visual);
  const imp = formatPieceImport(piece, framework);
  if (imp) blocks.push(imp);
  if (detail?.note) blocks.push(detail.note);
  const partsBlock = formatParts(detail, framework);
  if (partsBlock) blocks.push(partsBlock);
  const slotLines = detail?.slots ? formatSlots(detail.slots, framework) : [];
  if (slotLines.length > 0) blocks.push(`## Slots\n\n${slotLines.join("\n")}`);
  blocks.push(...piecePropsBlocks(detail));
  const examples = formatExample(detail, framework);
  if (examples.length > 0) blocks.push(`## Example\n\n${examples.join("\n\n")}`);
  if (family && family.recipes.length > 0) {
    blocks.push(`## Recipes\n\n${family.recipes.map((r) => `- ${r.need}: ${r.compose}`).join("\n")}`);
  }
  return `${blocks.join("\n\n")}\n`;
}

function appendPageEnhancements(md: string, primaryName: string | undefined, framework: Framework): string {
  const blocks = [md.trimEnd()];
  const propsText = extractSectionText(md, (heading) => heading === "props" || heading === "component props");
  if (propsText !== "" && !/^## Types\b/m.test(md)) {
    const typeLines = collectReferencedTypes(propsText);
    if (typeLines.length > 0) blocks.push(`## Types\n\n${typeLines.join("\n")}`);
  }
  if (primaryName && !/^## Example\b/m.test(md)) {
    const examples = formatExample(registry.pieceDetails?.[primaryName], framework);
    if (examples.length > 0) blocks.push(`## Example\n\n${examples.join("\n\n")}`);
  }
  return `${blocks.join("\n\n")}\n`;
}

function extractSectionText(md: string, match: (heading: string) => boolean): string {
  const lines = md.trimEnd().split(/\r?\n/);
  const out: string[] = [];
  let active = false;
  for (const line of lines) {
    const headingMatch = /^##\s+([^:\n]+)/.exec(line);
    if (headingMatch) {
      active = match(headingMatch[1]?.trim().toLowerCase() ?? "");
      continue;
    }
    if (active) out.push(line);
  }
  return out.join("\n");
}

function sliceSections(md: string, keep: (heading: string) => boolean): string {
  const lines = md.trimEnd().split(/\r?\n/);
  const head: string[] = [];
  const sections: { heading: string; lines: string[] }[] = [];
  let current: { heading: string; lines: string[] } | undefined;
  for (const line of lines) {
    const headingMatch = /^##\s+([^:\n]+)/.exec(line);
    if (headingMatch) {
      current = { heading: headingMatch[1]?.trim().toLowerCase() ?? "", lines: [line] };
      sections.push(current);
      continue;
    }
    if (current) current.lines.push(line);
    else head.push(line);
  }
  const kept = sections.filter((section) => keep(section.heading)).map((section) => section.lines.join("\n").trimEnd());
  return [...[head.join("\n").trimEnd()].filter(Boolean), ...kept].join("\n\n");
}

function applyViewMode(md: string, options: { compact: boolean; props: boolean; section: string | undefined }): string {
  if (options.section !== undefined) {
    const wanted = options.section.trim().toLowerCase();
    return sliceSections(md, (heading) => heading === wanted || heading.startsWith(wanted));
  }
  if (options.props) {
    return sliceSections(md, (heading) => PROPS_KEEP_SECTIONS.has(heading));
  }
  if (options.compact) {
    return sliceSections(md, (heading) => !COMPACT_DROP_SECTIONS.has(heading));
  }
  return md.trimEnd();
}

export const show: Command = {
  name: "show",
  summary: "print a component's docs page as markdown",
  usage: showUsage,
  run(argv, cwd) {
    return Promise.resolve(execute(argv, cwd));
  },
};

function parse(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h", default: false },
      framework: { type: "string" },
      compact: { type: "boolean", default: false },
      props: { type: "boolean", default: false },
      full: { type: "boolean", default: false },
      section: { type: "string" },
      json: { type: "boolean", default: false },
    },
  });
}

type ShowResult =
  | { ok: true; name: string; url: string; markdown: string; dedupeKey: string }
  | { ok: false; error: string; suggestions: string[] };

function renderTarget(
  target: ResolvedTarget,
  framework: Framework,
  options: { compact: boolean; props: boolean; full: boolean; section: string | undefined },
): ShowResult {
  if (target.kind === "missing") {
    const error = target.piece ? `${target.piece.name} has no docs page.` : `Unknown component ${target.query}.`;
    const suggestions = target.piece ? [] : closestNames(target.query);
    return { ok: false, error, suggestions };
  }
  if (target.kind === "page") {
    const filtered = appendPageEnhancements(filterMarkdown(target.page.md, framework), undefined, framework);
    const markdown = applyViewMode(filtered, options);
    return {
      ok: true,
      name: target.page.title,
      url: docsUrl(target.page.href),
      markdown,
      dedupeKey: `page:${target.page.href}`,
    };
  }
  const { piece, page } = target;
  const usePage = page !== undefined && (options.full || isPrimaryPiece(piece, page));
  const raw = usePage
    ? appendPageEnhancements(filterMarkdown(page.md, framework), piece.name, framework)
    : renderPieceMarkdown(piece, framework);
  const markdown = applyViewMode(raw, options);
  const urlPath = piece.docs ?? page?.href;
  return {
    ok: true,
    name: piece.name,
    url: urlPath ? docsUrl(urlPath) : "",
    markdown,
    dedupeKey: usePage ? `page:${page.href}` : `piece:${piece.name}`,
  };
}

function toJsonResult(item: ShowResult) {
  return item.ok
    ? { name: item.name, url: item.url, markdown: item.markdown }
    : { error: item.error, suggestions: item.suggestions };
}

function collectResults(
  positionals: readonly string[],
  framework: Framework,
  options: { compact: boolean; props: boolean; full: boolean; section: string | undefined },
): ShowResult[] {
  const seenKeys = new Set<string>();
  const results: ShowResult[] = [];
  for (const name of positionals) {
    const result = renderTarget(resolveTarget(name), framework, options);
    if (result.ok && seenKeys.has(result.dedupeKey)) continue;
    if (result.ok) seenKeys.add(result.dedupeKey);
    results.push(result);
  }
  return results;
}

function printTextResults(results: readonly ShowResult[], omitFooter: boolean): void {
  const blocks: string[] = [];
  for (const item of results) {
    if (!item.ok) {
      console.error(item.suggestions.length > 0 ? `${item.error} Closest: ${item.suggestions.join(", ")}` : item.error);
      continue;
    }
    blocks.push(!omitFooter && item.url ? `${item.markdown}\n\nDocs: ${item.url}` : item.markdown);
  }
  if (blocks.length > 0) console.log(blocks.join("\n\n---\n\n"));
}

function execute(argv: string[], cwd: string): number {
  let parsed: ReturnType<typeof parse>;
  try {
    parsed = parse(argv);
  } catch (error) {
    return usageError(error, showUsage);
  }
  const { values, positionals } = parsed;
  if (values.help) {
    console.log(showUsage);
    return 0;
  }
  let framework: Framework;
  try {
    framework = parseFramework(values.framework, cwd);
  } catch (error) {
    return usageError(error, showUsage);
  }
  if (positionals.length === 0) {
    console.error(`show needs a component name, for example: hmziq-brand show Rail\n\n${showUsage}`);
    return 2;
  }
  const options = { compact: values.compact, props: values.props, full: values.full, section: values.section };
  const results = collectResults(positionals, framework, options);
  const failed = results.some((item) => !item.ok);
  if (values.json) {
    const payload = positionals.length === 1 && results[0] ? toJsonResult(results[0]) : results.map(toJsonResult);
    console.log(JSON.stringify(payload));
    return failed ? 1 : 0;
  }
  const omitFooter = options.compact || options.props || options.section !== undefined;
  printTextResults(results, omitFooter);
  return failed ? 1 : 0;
}
