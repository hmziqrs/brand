import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { Command } from "./command.ts";

export const initUsage = `Usage: hmziq-brand init [options]

Scaffolds brand.config.ts, oxlint.config.ts and .oxfmtrc.json.
  --non-ui   skip the UI scope; keep only comments and suppressions
  --hook     add a .claude/settings.json PostToolUse hook calling hmziq-brand hook
  --force    overwrite files that already exist
  -h, --help show this

Never rewrites an existing tsconfig.json; it prints the extends line to add.`;

type Options = { nonUi: boolean; hook: boolean; force: boolean; help: boolean };

const stylesheets = ["src/styles/global.css", "src/styles/app.css", "src/app.css", "src/styles.css", "src/index.css", "app/globals.css"];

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

function guessStylesheet(cwd: string): string {
  return stylesheets.find((path) => existsSync(join(cwd, path))) ?? stylesheets[0] ?? "src/styles/global.css";
}

function repoScope(): string {
  return `    {
      name: "repo",
      paths: ["."],
      rules: ["comments", "suppressions"],
    },`;
}

function uiScope(stylesheet: string): string {
  return `    {
      name: "ui",
      paths: ["src"],
      html: "dist",
      stylesheet: ${JSON.stringify(stylesheet)},
    },`;
}

function brandConfig(nonUi: boolean, stylesheet: string): string {
  const scopes = nonUi ? repoScope() : [uiScope(stylesheet), repoScope()].join("\n");
  return `import { defineConfig } from "@hmziq/brand-check";

export default defineConfig({
  scopes: [
${scopes}
  ],
});
`;
}

const oxlintConfig = `import { defineConfig } from "oxlint";
import base from "@hmziq/brand-check/oxlint";
import typeAware from "@hmziq/brand-check/oxlint/type-aware";

export default defineConfig({
  extends: [base, typeAware],
});
`;

const hookSettings = `{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          {
            "type": "command",
            "command": "hmziq-brand hook",
            "timeout": 10
          }
        ]
      }
    ]
  }
}
`;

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
  write(cwd, "brand.config.ts", brandConfig(options.nonUi, guessStylesheet(cwd)), options.force);
  const legacy = [".oxlintrc.json", ".oxlintrc.jsonc"].find((name) => existsSync(join(cwd, name)));
  const oxlintName = typescript ? "oxlint.config.ts" : "oxlint.config.mjs";
  if (legacy !== undefined) {
    console.log(`skipped ${oxlintName} (${legacy} exists; add "@hmziq/brand-check/oxlint" to its extends)`);
  } else {
    write(cwd, oxlintName, oxlintConfig, options.force);
  }
  write(cwd, ".oxfmtrc.json", readFileSync(fileURLToPath(new URL("../../oxfmt.json", import.meta.url)), "utf8"), options.force);
  if (options.hook) write(cwd, ".claude/settings.json", hookSettings, options.force);
  console.log('tsconfig: add "@hmziq/brand-check/tsconfig.strict.json" to "extends" without dropping the existing one');
  return 0;
}

export const init: Command = {
  name: "init",
  summary: "scaffold brand, oxlint and oxfmt configs",
  usage: initUsage,
  run: (argv, cwd) => Promise.resolve(runInit(argv, cwd)),
};
