import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { checkI18n, i18nFailed, type I18nFinding } from "../i18n.ts";
import { usageError, type Command } from "./command.ts";

export const i18nUsage = `Usage: hmziq-brand i18n [find <query>] [options]

Checks a project's Paraglide catalog against the brand message packs:
pathPattern order and plugin version, brand messages present in every locale,
placeholders and plural forms (every variant), overrides of removed keys,
brandkit_* keys outside messages/brand/, region locales brand does not ship,
untranslated text, one translation per short term, Arabic punctuation and
stale compiled messages. It never writes a file.

Use \`hmziq-brand i18n find <query>\` to search English brand message keys.

Options:
  --project <dir>   the inlang project, default project.inlang
  --outdir <dir>    the compiled Paraglide folder, default src/lib/paraglide or src/paraglide
  --allow <text>    text that is the same in every language (repeatable)
  --term <text>     an English term allowed more than one translation (repeatable)
  --limit <n>       max matches for \`i18n find\`, default 10
  --strict          warnings fail too
  --format text|json
  --json            alias for --format json
  -h, --help        show this

Exit 1 on an error (or on a warning with --strict, or no match for \`i18n find\`).`;

function print(findings: readonly I18nFinding[]): void {
  for (const finding of findings) {
    const where = [finding.locale, finding.key].filter(Boolean).join(" ");
    console.log(`${finding.level.padEnd(7)} ${finding.code.padEnd(12)} ${where ? `${where}: ` : ""}${finding.message}`);
  }
  const errors = findings.filter((finding) => finding.level === "error").length;
  console.log(`i18n: ${errors} errors, ${findings.length - errors} warnings`);
}

function readJsonMessages(path: string): Record<string, string> {
  try {
    const raw: unknown = JSON.parse(readFileSync(path, "utf8"));
    if (typeof raw !== "object" || raw === null) return {};
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (!key.startsWith("$") && typeof value === "string") out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
}

function messageDirs(cwd: string, project: string | undefined): string[] {
  const settingsPath = resolve(cwd, project ?? "project.inlang", "settings.json");
  const base = dirname(settingsPath);
  const dirs = [
    join(base, "messages/brand"),
    join(cwd, "packages/brand-core/messages"),
    join(cwd, "node_modules/@hmziqrs/brand-core/messages"),
  ];
  return dirs.filter((dir) => existsSync(dir));
}

function addMessagesFromFile(path: string, found: Map<string, string>): void {
  for (const [key, value] of Object.entries(readJsonMessages(path))) {
    if (!found.has(key)) found.set(key, value);
  }
}

function collectEnglishInDir(rootDir: string, found: Map<string, string>): void {
  const stack = [rootDir];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.name === "en.json") addMessagesFromFile(path, found);
    }
  }
}

function loadEnglishCatalog(cwd: string, project: string | undefined): { key: string; value: string }[] {
  const found = new Map<string, string>();
  for (const dir of messageDirs(cwd, project)) {
    collectEnglishInDir(dir, found);
    if (found.size > 0) break;
  }
  return [...found.entries()].map(([key, value]) => ({ key, value }));
}

function scoreMessage(entry: { key: string; value: string }, phrase: string, tokens: readonly string[]): number {
  const keyLower = entry.key.toLowerCase();
  const valLower = entry.value.toLowerCase();
  let score = 0;
  if (keyLower === phrase || valLower === phrase) score += 20;
  else if (valLower.includes(phrase) || keyLower.includes(phrase)) score += 10;
  for (const token of tokens) {
    const word = new RegExp(`\\b${token}\\b`);
    if (word.test(keyLower.replaceAll("_", " "))) score += 4;
    else if (token.length >= 4 && keyLower.includes(token)) score += 2;
    if (word.test(valLower)) score += 3;
    else if (token.length >= 4 && valLower.includes(token)) score += 1;
  }
  return score;
}

function runI18nFind(query: string, cwd: string, options: { project?: string; limit: number; format: string }): number {
  const phrase = query.toLowerCase().trim();
  const tokens = phrase.split(/[^a-z0-9_]+/).filter(Boolean);
  const catalog = loadEnglishCatalog(cwd, options.project);
  const hits = catalog
    .map((entry) => ({ ...entry, score: scoreMessage(entry, phrase, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.key.localeCompare(b.key))
    .slice(0, options.limit);
  if (options.format === "json") {
    console.log(JSON.stringify(hits.map(({ key, value }) => ({ key, value }))));
    return hits.length > 0 ? 0 : 1;
  }
  if (hits.length === 0) {
    console.log(`No brand message matches "${query}".`);
    return 1;
  }
  for (const hit of hits) console.log(`${hit.key}: ${JSON.stringify(hit.value)}`);
  return 0;
}

function parseI18nArgs(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h", default: false },
      project: { type: "string" },
      outdir: { type: "string" },
      allow: { type: "string", multiple: true },
      term: { type: "string", multiple: true },
      limit: { type: "string" },
      strict: { type: "boolean", default: false },
      format: { type: "string", default: "text" },
      json: { type: "boolean", default: false },
    },
  });
}

export const i18n: Command = {
  name: "i18n",
  summary: "check the project's messages against the brand message packs",
  usage: i18nUsage,
  async run(argv, cwd) {
    let parsed: ReturnType<typeof parseI18nArgs>;
    try {
      parsed = parseI18nArgs(argv);
    } catch (error) {
      return usageError(error, i18nUsage);
    }
    const { values, positionals } = parsed;
    if (values.help) {
      console.log(i18nUsage);
      return 0;
    }
    if (values.format !== "text" && values.format !== "json") {
      return usageError(new Error("--format must be text or json"), i18nUsage);
    }
    const format = values.json ? "json" : values.format;
    if (positionals[0] === "find") {
      const query = positionals.slice(1).join(" ").trim();
      if (query === "") return usageError(new Error("i18n find needs a query"), i18nUsage);
      const limit = values.limit === undefined ? 10 : Number.parseInt(values.limit, 10);
      if (!Number.isFinite(limit) || limit <= 0)
        return usageError(new Error(`Invalid --limit "${values.limit}"`), i18nUsage);
      return runI18nFind(query, cwd, { project: values.project, limit, format });
    }
    if (positionals.length > 0) {
      return usageError(new Error(`Unexpected argument "${positionals[0]}"`), i18nUsage);
    }
    const findings = await checkI18n({
      cwd,
      project: values.project,
      outdir: values.outdir,
      strict: values.strict,
      allow: values.allow,
      terms: values.term,
    });
    if (format === "json") console.log(JSON.stringify(findings));
    else print(findings);
    return i18nFailed(findings, values.strict) ? 1 : 0;
  },
};
