import { parseArgs } from "node:util";
import { usageError, type Command } from "./command.ts";
import { parseFramework, type Framework } from "./framework.ts";
import {
  avoidNote,
  choiceUsing,
  closestNames,
  isUseNamed,
  docsUrl,
  familyById,
  pageForDocs,
  pageForSlug,
  pageUseNamed,
  pathOnly,
  pieceNamed,
  primitiveOf,
  registryFamilies,
  registryIndex,
  registryPieceDetails,
  registryTypes,
  usageOf,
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
  --all                           alias for --framework all
  --compact                       omit sections prose and Docs URL footer
  --props                         print only Import, Parts, Props, Component props, Slots and Types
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
const PROPS_KEEP_SECTIONS = new Set(["props", "component props", "slots", "parts", "types"]);
const COMPOSED_PARTS = /^[-*]\s+Parts:\s*Composed by the primitive:\s*([^.\n]+)/m;
const TRAILING_PAGE_SECTIONS = new Set(["do not", "invariants"]);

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
  const slugPage = pageForSlug(pageUseNamed(name)?.page ?? name);
  if (slugPage) return { kind: "page", page: slugPage };
  return { kind: "missing", query: name };
}

function hasPieceView(piece: Piece): boolean {
  if (piece.role === "internal" || piece.role === "deprecated") return false;
  return (
    Boolean(piece.svelte?.import) || Boolean(piece.astro?.import) || registryPieceDetails()[piece.name] !== undefined
  );
}

function familyForPage(page: Page): Family | undefined {
  const key = pathOnly(page.href);
  return registryFamilies().find((item) => item.docs !== null && pathOnly(item.docs) === key);
}

function isPrimaryPiece(piece: Piece, page: Page): boolean {
  if (page.slug.toLowerCase() === piece.name.toLowerCase()) return true;
  const family = familyForPage(page);
  if (family) return family.primitive.toLowerCase() === piece.name.toLowerCase();
  const importLine = page.md.split(/\r?\n/).find((line) => line.startsWith("Import:")) ?? "";
  const svelte = piece.svelte?.import;
  const astro = piece.astro?.import;
  if (svelte !== null && svelte !== undefined && importLine.includes(svelte)) return true;
  return astro !== null && astro !== undefined && importLine.includes(astro);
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

function filterMarkdown(md: string, framework: Framework): string {
  if (framework === "all") return md;
  const eol = md.includes("\r\n") ? "\r\n" : "\n";
  return md
    .split(/\r?\n/)
    .map((line) => (line.startsWith("Import:") ? filterImportLine(line, framework) : line))
    .join(eol);
}

function collectReferencedTypes(text: string): string[] {
  const available = registryTypes();
  if (Object.keys(available).length === 0) return [];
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

function singleFrameworkImport(
  target: string | null | undefined,
  other: string | null | undefined,
  label: "astro" | "svelte",
): string | undefined {
  if (target) return `Import: ${label} \`${target}\``;
  return other ? `Import: ${label === "astro" ? "Svelte" : "Astro"} only` : undefined;
}

function formatPieceImport(piece: Piece, framework: Framework): string | undefined {
  const rawSvelte = piece.svelte?.import;
  const rawAstro = piece.astro?.import;
  if (framework === "astro") return singleFrameworkImport(rawAstro, rawSvelte, "astro");
  if (framework === "svelte") return singleFrameworkImport(rawSvelte, rawAstro, "svelte");
  const parts: string[] = [];
  if (rawSvelte) parts.push(`svelte \`${rawSvelte}\``);
  if (rawAstro) parts.push(`astro \`${rawAstro}\``);
  else if (rawSvelte) parts.push("Svelte only");
  return parts.length > 0 ? `Import: ${parts.join(" · ")}` : undefined;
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

function otherFrameworkLabel(piece: Piece, framework: Framework): string | undefined {
  if (framework === "astro" && piece.svelte?.import && !piece.astro?.import) return "Svelte only";
  if (framework === "svelte" && piece.astro?.import && !piece.svelte?.import) return "Astro only";
  return undefined;
}

function renderOtherFrameworkMarkdown(piece: Piece, label: string): string {
  const blocks = [`# ${piece.name}`];
  if (piece.visual) blocks.push(piece.visual);
  blocks.push(`Import: ${label}`);
  return `${blocks.join("\n\n")}\n`;
}

function renderPieceMarkdown(piece: Piece, framework: Framework): string {
  const otherLabel = otherFrameworkLabel(piece, framework);
  if (otherLabel) return renderOtherFrameworkMarkdown(piece, otherLabel);
  const detail = registryPieceDetails()[piece.name];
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

function ownPieceNames(piece: Piece, md: string): Set<string> {
  const names = new Set([piece.name]);
  const match = COMPOSED_PARTS.exec(md);
  if (!match?.[1]) return names;
  for (const raw of match[1].split(",")) {
    const name = raw.trim();
    if (/^[A-Z][A-Za-z0-9_]*$/.test(name)) names.add(name);
  }
  return names;
}

function slotDiffText(sv: readonly string[], as: readonly string[]): string {
  const asSet = new Set(as);
  const svSet = new Set(sv);
  const shared = sv.filter((item) => asSet.has(item));
  const svOnly = sv.filter((item) => !asSet.has(item));
  const asOnly = as.filter((item) => !svSet.has(item));
  const diff = [
    svOnly.length > 0 ? `svelte: ${svOnly.join(", ")}` : "",
    asOnly.length > 0 ? `astro: ${asOnly.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("; ");
  return shared.length > 0 ? `${shared.join(", ")} (${diff})` : diff;
}

function formatSlotsLine(name: string, slots: KitSlots, framework: Framework): string | undefined {
  const sv = framework === "astro" ? [] : (slots.svelte ?? []);
  const as = framework === "svelte" ? [] : (slots.astro ?? []);
  if (sv.length === 0 && as.length === 0) return undefined;
  if (sv.length === 0) return `- ${name}: ${as.join(", ")}`;
  if (as.length === 0 || sv.join(",") === as.join(",")) return `- ${name}: ${sv.join(", ")}`;
  return `- ${name}: ${slotDiffText(sv, as)}`;
}

function hasMultiParts(detail: CliPieceDetail | undefined): boolean {
  const parts = detail?.parts;
  return (parts?.svelte?.length ?? 0) > 1 || (parts?.astro?.length ?? 0) > 1;
}

function formatPartLine(
  pieceName: string,
  list: readonly string[],
  fw: "svelte" | "astro",
  opts: { named: boolean; omitFw: boolean },
): string {
  const label = opts.omitFw ? (opts.named ? pieceName : "") : opts.named ? `${pieceName} (${fw})` : fw;
  return label ? `- ${label}: ${list.join(", ")}` : `- ${list.join(", ")}`;
}

function piecePartLines(
  piece: Piece,
  detail: CliPieceDetail | undefined,
  framework: Framework,
  named: boolean,
): string[] {
  const parts = detail?.parts;
  const opts = { named, omitFw: framework !== "all" || Boolean(piece.svelte?.import) !== Boolean(piece.astro?.import) };
  const out: string[] = [];
  if (framework !== "astro" && parts?.svelte && parts.svelte.length > 1) {
    out.push(formatPartLine(piece.name, parts.svelte, "svelte", opts));
  }
  if (framework !== "svelte" && parts?.astro && parts.astro.length > 1) {
    out.push(formatPartLine(piece.name, parts.astro, "astro", opts));
  }
  return out;
}

function formatPageParts(scoped: readonly Piece[], all: readonly Piece[], framework: Framework): string | undefined {
  const details = registryPieceDetails();
  const named = all.filter((entry) => hasMultiParts(details[entry.name])).length > 1;
  const lines = scoped.flatMap((entry) => piecePartLines(entry, details[entry.name], framework, named));
  return lines.length > 0 ? `## Parts\n\n${lines.join("\n")}` : undefined;
}

function pagePieces(page: Page): Piece[] {
  const key = pathOnly(page.href);
  const matches = registryIndex().pieces.filter(
    (piece) =>
      piece.role !== "internal" && piece.role !== "deprecated" && piece.docs !== null && pathOnly(piece.docs) === key,
  );
  const primaryName = familyForPage(page)?.primitive ?? page.slug;
  const primary = matches.find((piece) => piece.name.toLowerCase() === primaryName.toLowerCase());
  if (!primary) return matches;
  return [primary, ...matches.filter((piece) => piece.name !== primary.name)];
}

function scopedPiecesFor(page: Page, scopePiece: Piece | undefined): Piece[] {
  const all = pagePieces(page);
  if (!scopePiece) return all;
  const byName = new Map(all.map((entry) => [entry.name, entry]));
  return [...ownPieceNames(scopePiece, page.md)].flatMap((name) => {
    const found = byName.get(name);
    return found ? [found] : [];
  });
}

function buildPropsSections(scoped: readonly Piece[]): { blocks: string[]; text: string } {
  const details = registryPieceDetails();
  const propLines: string[] = [];
  const compPropLines: string[] = [];
  for (const entry of scoped) {
    const detail = details[entry.name];
    if (!detail?.props?.length) continue;
    if (detail.propsType) propLines.push(`- ${detail.propsType}: ${detail.props.join(", ")}`);
    else compPropLines.push(`- ${entry.name}: ${detail.props.join(", ")}`);
  }
  const blocks: string[] = [];
  if (propLines.length > 0) blocks.push(`## Props\n\n${propLines.join("\n")}`);
  if (compPropLines.length > 0) blocks.push(`## Component props\n\n${compPropLines.join("\n")}`);
  return { blocks, text: [...propLines, ...compPropLines].join("\n") };
}

function buildDynamicSections(
  page: Page,
  scopePiece: Piece | undefined,
  framework: Framework,
): { middle: string[]; propsText: string } {
  const details = registryPieceDetails();
  const family = familyForPage(page);
  const all = pagePieces(page);
  const scoped = scopedPiecesFor(page, scopePiece);
  const middle: string[] = [];
  if (family && family.recipes.length > 0) {
    middle.push(`## Recipes\n\n${family.recipes.map((r) => `- ${r.need}: ${r.compose}`).join("\n")}`);
  }
  const partsBlock = formatPageParts(scoped, all, framework);
  if (partsBlock) middle.push(partsBlock);
  const slotLines = scoped.flatMap((entry) => {
    const slots = details[entry.name]?.slots;
    const line = slots ? formatSlotsLine(entry.name, slots, framework) : undefined;
    return line ? [line] : [];
  });
  if (slotLines.length > 0) middle.push(`## Slots\n\n${slotLines.join("\n")}`);
  const props = buildPropsSections(scoped);
  middle.push(...props.blocks);
  if (family && family.replaces.length > 0) {
    middle.push(`## Replaces: ${family.replaces.join(", ")}`);
  }
  return { middle, propsText: props.text };
}

function headerSummary(headBlock: string): string | undefined {
  const lines = headBlock.split(/\r?\n/).map((line) => line.trim());
  const titleIndex = lines.findIndex((line) => line.startsWith("# "));
  if (titleIndex === -1) return undefined;
  return lines.slice(titleIndex + 1).find((line) => line !== "" && !line.startsWith("Import:"));
}

function dedupeSectionsBlock(block: string, summary: string): string | undefined {
  const lines = block.split(/\r?\n/);
  const heading = lines[0];
  const body = lines.slice(1).filter((line) => {
    const match = /^[-*]\s+[^:]+:\s*(.+)$/.exec(line.trim());
    return match === null || (match[1]?.trim() ?? "") !== summary;
  });
  if (!body.some((line) => line.trim() !== "")) return undefined;
  return [heading, ...body].join("\n").trimEnd();
}

function dedupeHeadSections(head: readonly string[]): string[] {
  const summary = head[0] ? headerSummary(head[0]) : undefined;
  if (!summary) return [...head];
  return head.flatMap((block) => {
    if (!/^##\s+sections\b/i.test(block)) return [block];
    const next = dedupeSectionsBlock(block, summary);
    return next !== undefined ? [next] : [];
  });
}

function renderPageMarkdown(
  page: Page,
  scopePiece: Piece | undefined,
  primaryName: string | undefined,
  framework: Framework,
): string {
  const filtered = filterMarkdown(page.md, framework).trimEnd();
  const baseBlocks = filtered.split(/\n{2,}(?=## )/);
  const { middle, propsText } = buildDynamicSections(page, scopePiece, framework);
  const splitIndex = baseBlocks.findIndex((block) => {
    const match = /^##\s+([^:\n]+)/.exec(block);
    return match !== null && TRAILING_PAGE_SECTIONS.has(match[1]?.trim().toLowerCase() ?? "");
  });
  const rawHead = splitIndex === -1 ? baseBlocks : baseBlocks.slice(0, splitIndex);
  const head = dedupeHeadSections(rawHead);
  const tail = splitIndex === -1 ? [] : baseBlocks.slice(splitIndex);
  const blocks = [...head, ...middle, ...tail];
  if (propsText !== "") {
    const typeLines = collectReferencedTypes(propsText);
    if (typeLines.length > 0) blocks.push(`## Types\n\n${typeLines.join("\n")}`);
  }
  if (primaryName) {
    const examples = formatExample(registryPieceDetails()[primaryName], framework);
    if (examples.length > 0) blocks.push(`## Example\n\n${examples.join("\n\n")}`);
  }
  return `${blocks.join("\n\n")}\n`;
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

function choiceNote(name: string): string | null {
  const using = choiceUsing(name);
  if (using !== undefined) {
    const uses = using.use.filter((use) => isUseNamed(use, name)).map((use) => `${usageOf(use)} for ${use.for}`);
    return `**The one to use:** ${uses.join("; ")}. ${using.rule}`;
  }
  return avoidNote(name);
}

function withChoice(markdown: string, name: string): string {
  const note = choiceNote(name);
  if (note === null) return markdown;
  const [title = "", ...rest] = markdown.split("\n");
  return [title, "", note, ...rest].join("\n");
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
      all: { type: "boolean", default: false },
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

function renderSlug(
  page: Page,
  framework: Framework,
  options: { compact: boolean; props: boolean; section: string | undefined },
): ShowResult {
  const rendered = applyViewMode(renderPageMarkdown(page, undefined, undefined, framework), options);
  const markdown = withChoice(rendered, page.href.split("/").at(-2) ?? "");
  return { ok: true, name: page.title, url: docsUrl(page.href), markdown, dedupeKey: `page:${page.href}` };
}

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
  if (target.kind === "page") return renderSlug(target.page, framework, options);
  const { piece, page } = target;
  const otherLabel = !options.full ? otherFrameworkLabel(piece, framework) : undefined;
  const usePage = page !== undefined && (options.full || isPrimaryPiece(piece, page));
  const raw = otherLabel
    ? renderOtherFrameworkMarkdown(piece, otherLabel)
    : usePage
      ? renderPageMarkdown(page, options.full ? undefined : piece, piece.name, framework)
      : renderPieceMarkdown(piece, framework);
  const markdown = withChoice(applyViewMode(raw, options), piece.name);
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
    framework = parseFramework(values.all ? "all" : values.framework, cwd);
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
