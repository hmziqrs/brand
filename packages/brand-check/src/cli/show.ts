import { parseArgs } from "node:util";
import { usageError, type Command } from "./command.ts";
import { parseFramework, type Framework } from "./framework.ts";
import { docsUrl, pageForDocs, pieceNamed, primitiveOf, registry, type Piece } from "./registry.ts";

export const showUsage = `Usage: hmziq-brand show <Name> [options]

Prints the docs page for a component or a family's primitive as markdown. The
text is the same as the docs page. Names match without regard to case, and a
family id such as rail resolves to its primitive.

Options:
  --framework <svelte|astro|all>  filter imports to one framework (auto-detected)
  --json                          print the name, docs URL and markdown as JSON
  -h, --help                      show this

Exit 1 when no component has that name or it has no docs page.`;

function resolvePiece(name: string): Piece | undefined {
  const wanted = name.toLowerCase();
  const family = registry.families.find((candidate) => candidate.family === wanted);
  return pieceNamed(name) ?? (family === undefined ? undefined : primitiveOf(family));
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

function closestNames(name: string, count = 3): string[] {
  const wanted = name.toLowerCase();
  const seen = new Set<string>();
  const names = [
    ...registry.pieces.map((piece) => piece.name),
    ...registry.families.map((family) => family.family),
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
    out.push(line);
  }
  return out.join(md.includes("\r\n") ? "\r\n" : "\n");
}

export const show: Command = {
  name: "show",
  summary: "print a component's docs page as markdown",
  usage: showUsage,
  run(argv, cwd) {
    return new Promise<number>((resolve) => resolve(execute(argv, cwd)));
  },
};

function parse(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h", default: false },
      framework: { type: "string" },
      json: { type: "boolean", default: false },
    },
  });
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
  const name = positionals[0];
  if (name === undefined) {
    console.error(`show needs a component name, for example: hmziq-brand show Rail\n\n${showUsage}`);
    return 2;
  }
  const piece = resolvePiece(name);
  const page = piece?.docs ? pageForDocs(piece.docs) : undefined;
  if (piece === undefined || page === undefined || piece.docs === null) {
    const error = piece === undefined ? `Unknown component ${name}.` : `${piece.name} has no docs page.`;
    const suggestions = piece === undefined ? closestNames(name) : [];
    if (values.json) {
      console.log(JSON.stringify({ error, suggestions }, null, 2));
    } else {
      console.error(suggestions.length > 0 ? `${error} Closest: ${suggestions.join(", ")}` : error);
    }
    return 1;
  }
  const markdown = filterMarkdown(page.md, framework);
  if (values.json) {
    console.log(JSON.stringify({ name: piece.name, url: docsUrl(piece.docs), markdown }, null, 2));
  } else {
    console.log(`${markdown.trimEnd()}\n\nDocs: ${docsUrl(piece.docs)}`);
  }
  return 0;
}
