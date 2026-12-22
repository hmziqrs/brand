import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import type { Dirent } from "node:fs";
import { dirname, join, relative } from "node:path";
import { brandCheckRoot } from "./tools.ts";
import { parseArgs } from "node:util";
import type { Command } from "./command.ts";
import { detectFramework, type Framework } from "./framework.ts";

export const initUsage = `Usage: hmziq-brand init [options]

Scaffolds brand.config.ts, oxlint.config.ts, .oxfmtrc.json and the hmziq-brand rules in AGENTS.md (find, families and show); an existing AGENTS.md gets only the rules it lacks appended.
With project.inlang/settings.json, adds an i18n scope: messages, locale-links, intl and rtl, and literal-text as a warning.
On Node without type stripping it writes brand.config.mjs and oxlint.config.mjs.
  --non-ui   skip the UI scope; keep only comments and suppressions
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

function writeSkills(cwd: string, nonUi: boolean, force: boolean): void {
  const source = skillsSourceDir();
  if (source === null) return;
  const targets = [".agents/skills", ".claude/skills"];
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (nonUi && entry.name === "brand-ui") continue;
    const skillDir = join(source, entry.name);
    const skillFile = join(skillDir, "SKILL.md");
    if (!existsSync(skillFile)) continue;
    const content = readFileSync(skillFile, "utf8");
    for (const target of targets) {
      const destDir = join(target, entry.name);
      const dest = join(destDir, "SKILL.md");
      const full = join(cwd, dest);
      if (existsSync(full) && readFileSync(full, "utf8") === content) {
        console.log(`skipped ${dest} (up to date)`);
        continue;
      }
      if (existsSync(full) && !force) {
        console.log(`skipped ${dest} (exists; use --force to overwrite)`);
        continue;
      }
      mkdirSync(join(cwd, target), { recursive: true });
      cpSync(skillDir, join(cwd, destDir), { recursive: true, force: true });
      console.log(`created ${dest}`);
    }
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

export function runInit(argv: string[], cwd: string, typescript: unknown = process.features.typescript): number {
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
  const existingOxlint = [
    "oxlint.config.ts",
    "oxlint.config.mts",
    "oxlint.config.mjs",
    "oxlint.config.cjs",
    ".oxlintrc.json",
    ".oxlintrc.jsonc",
  ].find((name) => existsSync(join(cwd, name)));
  const oxlintName = typescript ? "oxlint.config.ts" : "oxlint.config.mjs";
  if (existingOxlint !== undefined && (existingOxlint !== oxlintName || !options.force)) {
    console.log(`skipped ${oxlintName} (${existingOxlint} exists; add "@hmziqrs/brand-check/oxlint" to its extends)`);
  } else {
    write(cwd, oxlintName, oxlintConfig, options.force);
  }
  write(cwd, ".oxfmtrc.json", readFileSync(join(brandCheckRoot(import.meta.url), "oxfmt.json"), "utf8"), options.force);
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
  summary: "scaffold brand, oxlint and oxfmt configs",
  usage: initUsage,
  run: (argv, cwd) => Promise.resolve(runInit(argv, cwd)),
};
