import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { checkHtml, checkSource, type Finding, type HtmlRule, type SourceRule } from "../packages/brand-check/index.ts";
import { classScans, defines, exempt, root, roots, stock, under } from "./brand-scopes.ts";

type Example = { kind: "source"; file: string; rules: readonly SourceRule[] } | { kind: "html"; file: string; rules: readonly HtmlRule[] };
type Check = { why: string; paths: readonly string[]; scan: () => Promise<string[]>; examples: readonly Example[] };

const at = (path: string): string => join(root, path);
const line = (f: Finding): string => `${relative(root, f.file)}:${f.line ?? 0}  ${f.snippet}  (${f.message})`;
const scan = async (paths: readonly string[], rules: readonly SourceRule[], skip?: readonly string[]): Promise<string[]> =>
  (await checkSource(paths.map(at), { rules, exempt: skip, cwd: root })).map(line);
const tracked = (paths: readonly string[]): string[] =>
  Bun.spawnSync(["git", "ls-files", "-co", "--exclude-standard", "--", ...paths], { cwd: root })
    .stdout.toString()
    .split("\n")
    .filter((path) => path !== "" && existsSync(at(path)));
const examples = (stem: string, rules: readonly SourceRule[]): Example[] =>
  ["failing", "passing"].flatMap((state) => ["astro", "svelte"].map((ext): Example => ({ kind: "source", file: `${stem}-${state}.${ext}`, rules })));
const pages = (stem: string, rules: readonly HtmlRule[]): Example[] =>
  ["failing", "passing"].map((state): Example => ({ kind: "html", file: `${stem}-${state}.html`, rules }));

const conventions = [
  { name: "page lifecycle", pattern: /addEventListener\(\s*["'`]astro:page-load/, applies: (file: string) => file !== "packages/brand-core/src/page.ts", fix: "wire elements with onPage / mountEach from @hmziq/brand-core/page" },
  { name: "color module", pattern: /^\s*import\s/, applies: (file: string) => file === "packages/brand-core/src/color.ts", fix: "color.ts is a leaf module: keep it free of imports" },
  {
    name: "theme runtime",
    pattern: /localStorage\.(?:get|set|remove)Item\(\s*["'`]theme["'`]|classList\.(?:add|remove|toggle)\(\s*["'`]dark["'`]/,
    applies: (file: string) => file !== "packages/brand-core/src/theme.ts",
    fix: "use ThemeInit / ThemeToggle, or getTheme / setTheme from @hmziq/brand-core/theme",
  },
];
const source = /^(packages|boilerplates|apps)\/[^/]+\/src\/.+\.(ts|js|mjs|svelte|astro|html)$/;
const namingSource = /^(packages|boilerplates|apps)\/[^/]+\/src\/.+\.(ts|js|mjs|svelte|astro|html|json|css)$/;
const lockfiles = new Set(["package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb"]);

const checks = {
  colors: { why: "colors that don't come from the theme", paths: roots.colors, scan: () => scan(roots.colors, ["colors"], exempt.colors), examples: examples("colors", ["colors"]) },
  motion: { why: "movement on hover, press or focus; feedback is color-only", paths: roots.motion, scan: () => scan(roots.motion, ["motion"]), examples: examples("motion", ["motion"]) },
  labels: {
    why: "mono or spaced-out uppercase labels; use type.label or type.small",
    paths: roots.labels,
    scan: () => scan(roots.labels, ["labels"], exempt.labels),
    examples: [...examples("labels", ["labels"]), ...pages("labels", ["labels"]), ...pages("above-h1", ["above-h1"])],
  },
  scale: {
    why: "off the token set (spacing, type, radius, shadow)",
    paths: roots.scale,
    scan: async () => [...(await scan(roots.scale, ["scale"], exempt.scale)), ...(await scan(roots.scale, ["scale-names"], exempt.scaleNames))],
    examples: ["scale-failing.css", "scale-passing.css"].map((file): Example => ({ kind: "source", file, rules: ["scale"] })),
  },
  classes: {
    why: "classes Tailwind generates nothing for",
    paths: [...classScans.flatMap(([path, sheet]) => [path, sheet].flat()), ...defines],
    scan: async () => {
      const found = await Promise.all(classScans.map(async ([path, stylesheet, scanDefines]) => (await checkSource([at(path)], { rules: ["classes"], stylesheet, defines: scanDefines, cwd: root })).map(line)));
      return [...new Set(found.flat())];
    },
    examples: [],
  },
  comments: {
    why: "comments or suppressions",
    paths: roots.comments,
    scan: async () => {
      const files = tracked(roots.comments).filter((path) => under(roots.comments, path));
      return [...(await scan(files, ["comments"], exempt.comments)), ...(await scan(files, ["suppressions"], exempt.suppressions))];
    },
    examples: ["comments-failing.ts", "comments-passing.ts"].map((file): Example => ({ kind: "source", file, rules: ["comments", "suppressions"] })),
  },
  naming: {
    why: "kicker or eyebrow labels above a heading",
    paths: [],
    scan: () =>
      Promise.resolve(
        tracked(["."]).flatMap((file) => {
          if (!namingSource.test(file) || under(stock, file)) return [];
          return readFileSync(at(file), "utf8")
            .split("\n")
            .flatMap((text, i) => (/\b(?:kicker|eyebrow)\b/i.test(text) ? [`${file}:${i + 1}  ${text.trim()}  (remove it: the heading carries itself)`] : []));
        }),
      ),
    examples: [],
  },
  conventions: {
    why: "convention breaks",
    paths: [],
    scan: () =>
      Promise.resolve(
        tracked(["."]).flatMap((file) => {
          if (lockfiles.has(file.split("/").at(-1) ?? "")) return [`${file}  bun only: bun.lock is the only lockfile; delete it`];
          if (!source.test(file)) return [];
          const lines = readFileSync(at(file), "utf8").split("\n");
          return conventions.filter((rule) => rule.applies(file)).flatMap((rule) => lines.flatMap((text, i) => (rule.pattern.test(text) ? [`${file}:${i + 1}  ${rule.name}: ${rule.fix}`] : [])));
        }),
      ),
    examples: [],
  },
} satisfies Record<string, Check>;

type Name = keyof typeof checks;
const isName = (name: string): name is Name => Object.hasOwn(checks, name);

async function selfTest(example: Example): Promise<string[]> {
  const path = at(`scripts/examples/${example.file}`);
  const found = example.kind === "html" ? await checkHtml(path, { rules: example.rules }) : await checkSource([path], { rules: example.rules });
  if (example.file.includes("-passing")) return found.map((f) => `${example.file} should pass: ${line(f)}`);
  return example.rules.filter((rule) => !found.some((f) => f.rule === rule)).map((rule) => `${example.file} no longer trips ${rule}`);
}

async function run(name: Name): Promise<boolean> {
  const check: Check = checks[name];
  const missing = check.paths.filter((path) => !existsSync(at(path))).map((path) => `${path} is missing; the check no longer covers it`);
  const tested = await Promise.all(check.examples.map(selfTest));
  const problems = [...missing, ...tested.flat(), ...(await check.scan())];
  if (!problems.length) return true;
  console.error(`${name}: ${problems.length} ${check.why}`);
  for (const problem of problems) console.error(`  ${problem}`);
  return false;
}

const asked = process.argv.slice(2);
const unknown = asked.filter((name) => !isName(name));
if (unknown.length) throw new Error(`Unknown check: ${unknown.join(", ")}. Known: ${Object.keys(checks).join(", ")}`);
const names = asked.filter(isName);
const selected = names.length ? names : (Object.keys(checks).filter(isName));
const results = await Promise.all(selected.map(run));
if (results.includes(false)) process.exit(1);
console.log(`brand lint ok: ${selected.join(", ")}`);
