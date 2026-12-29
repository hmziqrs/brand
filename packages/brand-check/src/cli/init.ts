import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import type { Dirent } from "node:fs";
import { dirname, join, relative } from "node:path";
import basePreset from "../../oxlint.js";
import typeAwarePreset from "../../oxlint/type-aware.js";
import { brandCheckRoot } from "./tools.ts";
import { parseArgs } from "node:util";
import type { Command } from "./command.ts";
import { detectFramework, type Framework } from "./framework.ts";

export const initUsage = `Usage: hmziq-brand init [options]

Scaffolds brand.config.ts, [fmt] and [lint] in bunfig.toml (under Bun), AGENTS.md rules (find, families and show), CLAUDE.md (@AGENTS.md), and the bundled agent skills in .agents/skills/ and .claude/skills/; an existing AGENTS.md gets only the rules it lacks appended.
On Node, or when an oxlint/oxfmt config already exists, writes oxlint.config.ts and .oxfmtrc.json instead of bunfig.toml.
With project.inlang/settings.json, adds an i18n scope: messages, locale-links, intl and rtl, and literal-text as a warning.
On Node without type stripping it writes brand.config.mjs and oxlint.config.mjs.
  --non-ui   skip the UI scope and UI-only skills; keep comments, suppressions and brand-migrate
  --hook     add a .claude/settings.json PostToolUse hook calling hmziq-brand hook
  --force    overwrite existing files (AGENTS.md is always appended to, never overwritten)
  -h, --help show this

Never rewrites an existing tsconfig.json; it prints the extends line to add.`;

type Options = { nonUi: boolean; hook: boolean; force: boolean; help: boolean };

const stylesheets = [
  "src/styles/global.css",
  "src/styles/app.css",
  "src/app.css",
  "src/styles.css",
  "src/index.css",
  "app/globals.css",
];
const brandNames = ["brand.config.ts", "brand.config.js", "brand.config.mjs", "brand.config.json"];
const tailwind = /@import\s+["']tailwindcss["']|@tailwind\s/;

function parseInit(argv: string[]): Options {
  const { values } = parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      "non-ui": { type: "boolean", default: false },
      hook: { type: "boolean", default: false },
      force: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  return { nonUi: values["non-ui"], hook: values.hook, force: values.force, help: values.help };
}

function hasTailwind(file: string): boolean {
  try {
    return tailwind.test(readFileSync(file, "utf8"));
  } catch {
    return false;
  }
}

function scanStylesheets(dir: string, depth: number): string | null {
  if (depth > 4) return null;
  let entries: Dirent[];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return null;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = scanStylesheets(path, depth + 1);
      if (found !== null) return found;
    } else if (entry.name.endsWith(".css") && hasTailwind(path)) {
      return path;
    }
  }
  return null;
}

function findStylesheet(cwd: string): string | null {
  for (const path of stylesheets) {
    const file = join(cwd, path);
    if (existsSync(file) && hasTailwind(file)) return path;
  }
  const scanned = scanStylesheets(join(cwd, "src"), 0);
  return scanned === null ? null : relative(cwd, scanned).split("\\").join("/");
}

function repoScope(): string {
  return `    {
      name: "repo",
      paths: ["."],
      rules: ["suppressions"],
      enable: ["comments"],
    },`;
}

function uiScope(stylesheet: string | null): string {
  if (stylesheet !== null) {
    return `    {
      name: "ui",
      paths: ["src"],
      html: "dist",
      stylesheet: ${JSON.stringify(stylesheet)},
      profile: "hmziq",
    },`;
  }
  const rules = [
    "colors",
    "motion",
    "controls",
    "labels",
    "scale",
    "scale-names",
    "radius-nesting",
    "primitive-copy",
    "suppressions",
    "kit-shadow",
    "sources",
    "section-lede-prop",
    "split-heading",
    "above-h1",
    "footer-form",
    "duplicate-lede",
    "site-chrome",
    "sticky-nav",
    "flat-mark",
    "section-lede",
    "gray-band",
    "post-rows",
    "material-use",
    "glass-ground",
    "unique-title",
    "shared-og",
    "empty-link",
    "missing-asset",
    "empty-search",
    "link-slash",
  ];
  return `    {
      name: "ui",
      paths: ["src"],
      html: "dist",
      rules: [${rules.map((rule) => `"${rule}"`).join(", ")}],
    },`;
}

function i18nScope(): string {
  const rules = ["messages", "locale-links", "intl", "rtl", "literal-text"];
  return `    {
      name: "i18n",
      paths: ["src"],
      rules: [],
      enable: [${rules.map((rule) => `"${rule}"`).join(", ")}],
      warn: ["rtl", "literal-text"],
      exempt: { "*": ["**/paraglide/**"] },
    },`;
}

function brandConfig(nonUi: boolean, stylesheet: string | null, typescript: unknown, i18n: boolean): string {
  const parts = nonUi ? [repoScope()] : [uiScope(stylesheet), repoScope()];
  if (i18n) parts.push(i18nScope());
  const body = `  scopes: [\n${parts.join("\n")}\n  ],`;
  if (!typescript) return `export default {\n${body}\n};\n`;
  return `import { defineConfig } from "@hmziqrs/brand-check";

export default defineConfig({
${body}
});
`;
}

const oxlintConfig = `import base from "@hmziqrs/brand-check/oxlint";
import typeAware from "@hmziqrs/brand-check/oxlint/type-aware";

export default {
  extends: [base, typeAware],
};
`;

const hookSettings = `{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          {
            "type": "command",
            "command": "cd \\"$CLAUDE_PROJECT_DIR\\" && ./node_modules/.bin/hmziq-brand hook",
            "timeout": 10
          }
        ]
      }
    ]
  }
}
`;

const agentsRules = [
  'Before building UI run `bunx hmziq-brand find "<need>" --compact`; compose the primitive and driver it names. Run `bunx hmziq-brand families --compact` before adding any component.',
  "Never add a component that only presets another component's prop: use the family recipe `bunx hmziq-brand show <Name> --section recipes` lists instead.",
  "Every new shared component needs a family or a job and a docs entry; run `bunx hmziq-brand find` first so it does not copy a kit piece.",
];

function frameworkRule(framework: Framework): string | null {
  if (framework !== "astro" && framework !== "svelte") return null;
  return `Framework: ${framework} (auto-detected by hmziq-brand find/show).`;
}

function writeAgents(cwd: string, nonUi: boolean): void {
  const fw = nonUi ? "all" : detectFramework(cwd, true);
  const fwRule = frameworkRule(fw);
  const rules = fwRule === null ? agentsRules : [...agentsRules, fwRule];
  const file = join(cwd, "AGENTS.md");
  if (!existsSync(file)) {
    write(cwd, "AGENTS.md", `# AGENTS.md\n\n${rules.map((rule) => `- ${rule}\n`).join("")}`, false);
    return;
  }
  const text = readFileSync(file, "utf8");
  const hasFrameworkLine = /Framework:\s*(astro|svelte)\b/i.test(text);
  const missing = rules.filter((rule) => {
    if (fwRule !== null && rule === fwRule && hasFrameworkLine) return false;
    return !text.includes(rule);
  });
  if (missing.length === 0) {
    console.log("skipped AGENTS.md (already has the hmziq-brand rules)");
    return;
  }
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const head = text === "" ? `# AGENTS.md${eol}${eol}` : text.endsWith("\n") ? text : `${text}${eol}`;
  writeFileSync(file, `${head}${missing.map((rule) => `- ${rule}${eol}`).join("")}`);
  console.log(`updated AGENTS.md (added ${missing.length} hmziq-brand rule${missing.length === 1 ? "" : "s"})`);
}

function writeClaudeMd(cwd: string): void {
  const file = join(cwd, "CLAUDE.md");
  if (!existsSync(file)) {
    write(cwd, "CLAUDE.md", "@AGENTS.md\n", false);
    return;
  }
  const text = readFileSync(file, "utf8");
  if (/(^|\r?\n)@AGENTS\.md(\r?\n|$)/.test(text)) {
    console.log("skipped CLAUDE.md (already imports @AGENTS.md)");
    return;
  }
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const head = text === "" ? "" : text.endsWith("\n") ? text : `${text}${eol}`;
  writeFileSync(file, `${head}@AGENTS.md${eol}`);
  console.log("updated CLAUDE.md (added @AGENTS.md)");
}

function skillsSourceDir(): string | null {
  const pkgRoot = brandCheckRoot(import.meta.url);
  const bundled = join(pkgRoot, "dist", "skills");
  if (existsSync(bundled)) return bundled;
  const repo = join(pkgRoot, "..", "..", "skills");
  return existsSync(repo) ? repo : null;
}

const uiOnlySkills = new Set(["brand-ui", "brand-translate", "brand-i18n-audit"]);

function listSkillFiles(dir: string, prefix = ""): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "evals" || entry.name === "__pycache__" || entry.name === "node_modules") continue;
    const rel = prefix === "" ? entry.name : join(prefix, entry.name);
    if (entry.isDirectory()) files.push(...listSkillFiles(join(dir, entry.name), rel));
    else files.push(rel);
  }
  return files.toSorted();
}

function skillMatches(sourceDir: string, destDir: string, files: readonly string[]): boolean {
  return files.every((rel) => {
    const target = join(destDir, rel);
    return existsSync(target) && readFileSync(target).equals(readFileSync(join(sourceDir, rel)));
  });
}

function copySkillTree(sourceDir: string, destDir: string, files: readonly string[]): void {
  for (const rel of files) {
    const to = join(destDir, rel);
    mkdirSync(dirname(to), { recursive: true });
    cpSync(join(sourceDir, rel), to, { force: true });
  }
}

type SkillSync = { name: string; sourceDir: string; files: readonly string[]; force: boolean };

function syncSkillToTarget(cwd: string, target: string, skill: SkillSync): void {
  const destDir = join(target, skill.name);
  const dest = join(destDir, "SKILL.md");
  const fullDestDir = join(cwd, destDir);
  const full = join(cwd, dest);
  if (existsSync(full) && skillMatches(skill.sourceDir, fullDestDir, skill.files)) {
    console.log(`skipped ${dest} (up to date)`);
    return;
  }
  if (existsSync(full) && !skill.force) {
    console.log(`skipped ${dest} (exists; use --force to overwrite)`);
    return;
  }
  mkdirSync(join(cwd, target), { recursive: true });
  copySkillTree(skill.sourceDir, fullDestDir, skill.files);
  console.log(`created ${dest}`);
}

function writeSkills(cwd: string, nonUi: boolean, force: boolean): void {
  const source = skillsSourceDir();
  if (source === null) return;
  const targets = [".agents/skills", ".claude/skills"];
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (nonUi && uiOnlySkills.has(entry.name)) continue;
    const sourceDir = join(source, entry.name);
    if (!existsSync(join(sourceDir, "SKILL.md"))) continue;
    const files = listSkillFiles(sourceDir);
    for (const target of targets) syncSkillToTarget(cwd, target, { name: entry.name, sourceDir, files, force });
  }
}

function write(cwd: string, path: string, content: string, force: boolean): boolean {
  const file = join(cwd, path);
  if (existsSync(file) && !force) {
    console.log(`skipped ${path} (exists; use --force to overwrite)`);
    return false;
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  console.log(`created ${path}`);
  return true;
}

function writeBrand(cwd: string, name: string, content: string, force: boolean): void {
  const existing = brandNames.find((candidate) => existsSync(join(cwd, candidate)));
  if (existing !== undefined && !force) {
    console.log(`skipped ${existing} (exists; use --force to overwrite)`);
    return;
  }
  if (existing !== undefined) rmSync(join(cwd, existing), { force: true });
  write(cwd, name, content, true);
}

const oxlintConfigFiles = [
  "oxlint.config.ts",
  "oxlint.config.mts",
  "oxlint.config.mjs",
  "oxlint.config.cjs",
  ".oxlintrc.json",
  ".oxlintrc.jsonc",
];
const oxfmtConfigFiles = [
  ".oxfmtrc.json",
  ".oxfmtrc.jsonc",
  "oxfmt.config.ts",
  "oxfmt.config.mts",
  "oxfmt.config.mjs",
  "oxfmt.config.cjs",
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const tomlKey = (key: string): string => (/^[A-Za-z0-9_-]+$/.test(key) ? key : JSON.stringify(key));

function tomlValue(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(tomlValue).join(", ")}]`;
  if (isRecord(value)) {
    const entries = Object.entries(value).map(([key, item]) => `${tomlKey(key)} = ${tomlValue(item)}`);
    return `{ ${entries.join(", ")} }`;
  }
  return JSON.stringify(value);
}

function formatFmtSection(oxfmt: Record<string, unknown>): string {
  const lines = ["[fmt]"];
  for (const [key, value] of Object.entries(oxfmt)) {
    if (key === "ignorePatterns" && Array.isArray(value)) {
      lines.push("ignorePatterns = [", ...value.map((item) => `  ${tomlValue(item)},`), "]");
    } else {
      lines.push(`${tomlKey(key)} = ${tomlValue(value)}`);
    }
  }
  return lines.join("\n");
}

function formatLintOverrides(overrides: unknown): string[] {
  if (!Array.isArray(overrides)) return [];
  const blocks: string[] = [];
  for (const entry of overrides) {
    if (!isRecord(entry)) continue;
    const lines = ["[[lint.overrides]]", `files = ${tomlValue(entry.files)}`];
    if (isRecord(entry.rules)) {
      lines.push("[lint.overrides.rules]");
      for (const [key, value] of Object.entries(entry.rules)) {
        lines.push(`${tomlKey(key)} = ${tomlValue(value)}`);
      }
    }
    blocks.push(lines.join("\n"));
  }
  return blocks;
}

function bunfigContent(): string {
  const oxfmt = JSON.parse(readFileSync(join(brandCheckRoot(import.meta.url), "oxfmt.json"), "utf8")) as Record<
    string,
    unknown
  >;
  const rules: Record<string, unknown> = {
    ...(isRecord(basePreset.rules) ? basePreset.rules : {}),
    ...(isRecord(typeAwarePreset.rules) ? typeAwarePreset.rules : {}),
  };
  const categories = ["correctness", "suspicious", "pedantic", "perf", "style", "restriction", "nursery"];
  const sections = [
    formatFmtSection(oxfmt),
    "[lint]\ntypeAware = true\ndenyWarnings = true",
    ["[lint.categories]", ...categories.map((name) => `${name} = "off"`)].join("\n"),
    ["[lint.rules]", ...Object.entries(rules).map(([key, value]) => `${tomlKey(key)} = ${tomlValue(value)}`)].join(
      "\n",
    ),
    ...formatLintOverrides(basePreset.overrides),
  ];
  return `${sections.join("\n\n")}\n`;
}

const bunfigLintOrFmtHeader = /^\s*\[{1,2}(?:fmt|lint)(?:\.|\])/m;

function stripBunfigLintAndFmt(text: string): string {
  const sections: string[] = [];
  let current: string[] = [];
  let skip = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*\[{1,2}[^[\]]+\]{1,2}\s*$/.test(line)) {
      if (current.length > 0 && !skip) sections.push(current.join("\n"));
      current = [line];
      skip = bunfigLintOrFmtHeader.test(line);
      continue;
    }
    current.push(line);
  }
  if (current.length > 0 && !skip) sections.push(current.join("\n"));
  return sections.join("\n").trimEnd();
}

function writeBunfig(cwd: string, force: boolean): void {
  const file = join(cwd, "bunfig.toml");
  const generated = bunfigContent();
  if (!existsSync(file)) {
    write(cwd, "bunfig.toml", generated, true);
    return;
  }
  const text = readFileSync(file, "utf8");
  if (bunfigLintOrFmtHeader.test(text)) {
    if (!force) {
      console.log("skipped bunfig.toml (already has [fmt] or [lint]; use --force to overwrite)");
      return;
    }
    const kept = stripBunfigLintAndFmt(text);
    writeFileSync(file, kept === "" ? generated : `${kept}\n\n${generated}`);
    console.log("updated bunfig.toml (replaced [fmt] and [lint])");
    return;
  }
  const trimmed = text.trimEnd();
  writeFileSync(file, trimmed === "" ? generated : `${trimmed}\n\n${generated}`);
  console.log("updated bunfig.toml (added [fmt] and [lint])");
}

function writeNodeLintAndFmt(
  cwd: string,
  typescript: unknown,
  force: boolean,
  existingOxlint: string | undefined,
): void {
  const oxlintName = typescript ? "oxlint.config.ts" : "oxlint.config.mjs";
  if (existingOxlint !== undefined && (existingOxlint !== oxlintName || !force)) {
    console.log(`skipped ${oxlintName} (${existingOxlint} exists; add "@hmziqrs/brand-check/oxlint" to its extends)`);
  } else {
    write(cwd, oxlintName, oxlintConfig, force);
  }
  write(cwd, ".oxfmtrc.json", readFileSync(join(brandCheckRoot(import.meta.url), "oxfmt.json"), "utf8"), force);
}

function isBunProject(cwd: string): boolean {
  if (typeof process.versions.bun === "string" || existsSync(join(cwd, "bunfig.toml"))) return true;
  const manifest = join(cwd, "package.json");
  if (!existsSync(manifest)) return false;
  try {
    const parsed = JSON.parse(readFileSync(manifest, "utf8")) as { packageManager?: unknown };
    return typeof parsed.packageManager === "string" && parsed.packageManager.startsWith("bun@");
  } catch {
    return false;
  }
}

export function runInit(
  argv: string[],
  cwd: string,
  typescript: unknown = process.features.typescript,
  isBun = isBunProject(cwd),
): number {
  let options: Options;
  try {
    options = parseInit(argv);
  } catch (error) {
    console.error(`${error instanceof Error ? error.message : String(error)}\n\n${initUsage}`);
    return 2;
  }
  if (options.help) {
    console.log(initUsage);
    return 0;
  }
  const brandName = typescript ? "brand.config.ts" : "brand.config.mjs";
  const i18n = existsSync(join(cwd, "project.inlang", "settings.json"));
  writeBrand(cwd, brandName, brandConfig(options.nonUi, findStylesheet(cwd), typescript, i18n), options.force);
  const existingOxlint = oxlintConfigFiles.find((name) => existsSync(join(cwd, name)));
  const existingOxfmt = oxfmtConfigFiles.find((name) => existsSync(join(cwd, name)));
  if (isBun && existingOxlint === undefined && existingOxfmt === undefined) {
    writeBunfig(cwd, options.force);
  } else {
    writeNodeLintAndFmt(cwd, typescript, options.force, existingOxlint);
  }
  writeAgents(cwd, options.nonUi);
  writeClaudeMd(cwd);
  writeSkills(cwd, options.nonUi, options.force);
  if (options.hook) write(cwd, ".claude/settings.json", hookSettings, options.force);
  console.log(
    'tsconfig: add "@hmziqrs/brand-check/tsconfig.strict.json" to "extends" without dropping the existing one',
  );
  return 0;
}

export const init: Command = {
  name: "init",
  summary: "scaffold brand config and bunfig.toml (or oxlint/oxfmt on Node)",
  usage: initUsage,
  run: (argv, cwd) => Promise.resolve(runInit(argv, cwd)),
};
