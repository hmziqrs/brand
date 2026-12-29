import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  checkHtml,
  checkSource,
  createScanCache,
  loadConfig,
  resolveScopes,
  scopeExemption,
  type Finding,
  type HtmlRule,
  type ResolvedScope,
  type SourceRule,
} from "../packages/brand-check/index.ts";

type Example =
  | { kind: "source"; file: string; rules: readonly SourceRule[] }
  | { kind: "html"; file: string; rules: readonly HtmlRule[] };
type Check = {
  why: string;
  paths: readonly string[];
  scan: () => Promise<string[]>;
  examples: readonly Example[];
  report?: boolean;
};

const root = fileURLToPath(new URL("..", import.meta.url));
const at = (path: string): string => join(root, path);
const line = (finding: Finding): string =>
  `${relative(root, finding.file)}:${finding.line ?? 0}  ${finding.snippet}  (${finding.message})`;

const loaded = await loadConfig(at("brand.config.ts"));
const scopes = resolveScopes(loaded);
const scope = (name: string): ResolvedScope => {
  const found = scopes.find((candidate) => candidate.name === name);
  if (found === undefined) throw new Error(`brand.config.ts has no "${name}" scope`);
  return found;
};
const classScopes = scopes.filter((candidate) => candidate.name.startsWith("classes-"));

const scanCache = createScanCache();
let cachedRepoTracked: string[] | undefined;

const readCached = (file: string): Promise<string> => {
  const cached = scanCache.files.get(file);
  if (cached !== undefined) return cached;
  const promise = readFile(file, "utf8");
  scanCache.files.set(file, promise);
  return promise;
};

const scanPaths = async (
  target: ResolvedScope,
  paths: readonly string[],
  rules: readonly SourceRule[],
): Promise<string[]> => {
  const found = await checkSource(paths, {
    rules,
    exempt: scopeExemption(target),
    cwd: target.dir,
    stylesheet: target.stylesheet.length > 0 ? target.stylesheet : undefined,
    defines: target.defines.length > 0 ? target.defines : undefined,
    since: target.since,
    cache: scanCache,
  });
  return found.map(line);
};

const scan = (target: ResolvedScope, rules: readonly SourceRule[] = target.sourceRules): Promise<string[]> =>
  scanPaths(target, target.paths, rules);

const repoPath = (path: string): string => (isAbsolute(path) ? relative(root, path) : path);
const tracked = (paths: readonly string[]): string[] => {
  if (paths.length === 1 && paths[0] === "." && cachedRepoTracked !== undefined) return cachedRepoTracked;
  const result = Bun.spawnSync(["git", "ls-files", "-co", "--exclude-standard", "--", ...paths.map(repoPath)], {
    cwd: root,
  });
  if (result.exitCode !== 0)
    throw new Error(`git ls-files failed (exit ${result.exitCode}): ${result.stderr.toString().trim()}`);
  const files = result.stdout
    .toString()
    .split("\n")
    .filter((path) => path !== "" && existsSync(at(path)));
  if (paths.length === 1 && paths[0] === ".") cachedRepoTracked = files;
  return files;
};

const examples = (stem: string, rules: readonly SourceRule[]): Example[] =>
  ["failing", "passing"].flatMap((state) =>
    ["astro", "svelte"].map((ext): Example => ({ kind: "source", file: `${stem}-${state}.${ext}`, rules })),
  );
const pages = (stem: string, rules: readonly HtmlRule[]): Example[] =>
  ["failing", "passing"].map((state): Example => ({ kind: "html", file: `${stem}-${state}.html`, rules }));

const conventions = [
  {
    name: "page lifecycle",
    pattern: /addEventListener\(\s*["'`]astro:page-load/,
    applies: (file: string) => file !== "packages/brand-core/src/page.ts",
    fix: "wire elements with onPage / mountEach from @hmziqrs/brand-core/page",
  },
  {
    name: "color module",
    pattern: /^\s*import\s/,
    applies: (file: string) => file === "packages/brand-core/src/color.ts",
    fix: "color.ts is a leaf module: keep it free of imports",
  },
  {
    name: "theme runtime",
    pattern:
      /localStorage\.(?:get|set|remove)Item\(\s*["'`]theme["'`]|classList\.(?:add|remove|toggle)\(\s*["'`]dark["'`]/,
    applies: (file: string) => file !== "packages/brand-core/src/theme.ts",
    fix: "use ThemeInit / ThemeToggle, or getTheme / setTheme from @hmziqrs/brand-core/theme",
  },
  {
    name: "locale runtime",
    pattern:
      /localStorage\.(?:get|set|remove)Item\(\s*["'`](?:locale|lang|language|PARAGLIDE_LOCALE)["'`]|document\.cookie\s*=[^;\n]*\b(?:locale|lang|PARAGLIDE_LOCALE)\s*=|searchParams\.(?:get|set)\(\s*["'`](?:lang|locale)["'`]|\?(?:lang|locale)=/,
    applies: (file: string) => /^(?:apps|boilerplates)\/[^/]+\/src\//.test(file) && !file.includes("/paraglide/"),
    fix: "use real locale URL prefixes (/ar/..., /zh/..., base locale at /) with createI18nMiddleware and [locale] routes",
  },
];
const source = /^(packages|boilerplates|apps)\/[^/]+\/src\/.+\.(ts|js|mjs|svelte|astro|html)$/;
const namingSource = /^(packages|boilerplates|apps)\/[^/]+\/src\/.+\.(ts|js|mjs|svelte|astro|html|json|css)$/;
const stockDirs = ["packages/brand-astro/src/starwind/", "packages/brand-svelte/src/lib/ui/"];
const isStock = (file: string): boolean =>
  stockDirs.some((dir) => file.startsWith(dir)) && !file.startsWith("packages/brand-svelte/src/lib/ui/combobox/");
const namingPattern = /\b(?:kicker|eyebrow)\b/i;

function scanNamingFile(file: string, text: string): string[] {
  if (!namingPattern.test(text)) return [];
  return text
    .split("\n")
    .flatMap((lineText, i) =>
      namingPattern.test(lineText)
        ? [`${file}:${i + 1}  ${lineText.trim()}  (remove it: the heading carries itself)`]
        : [],
    );
}

function scanConventionFile(file: string, text: string): string[] {
  const rules = conventions.filter((rule) => rule.applies(file) && rule.pattern.test(text));
  if (rules.length === 0) return [];
  const lines = text.split("\n");
  return rules.flatMap((rule) =>
    lines.flatMap((lineText, i) =>
      rule.pattern.test(lineText) ? [`${file}:${i + 1}  ${rule.name}: ${rule.fix}`] : [],
    ),
  );
}

const lockfiles = new Set(["package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb"]);
const colors = scope("colors");
const motion = scope("motion");
const labels = scope("labels");
const scale = scope("scale");
const comments = scope("comments");
const i18nKit = scope("i18n-kit");
const i18nCore = scope("i18n-core");
const i18nStarters = scope("i18n-starters");
const i18nRules: readonly SourceRule[] = ["literal-text", "rtl", "intl", "messages", "locale-links"];
const starterRules: readonly SourceRule[] = ["rtl", "intl", "messages", "locale-links"];
const wrapperScope = scope("wrapper");
const greyScope = scope("grey-surface");

const checks = {
  colors: {
    why: "colors that don't come from the theme",
    paths: colors.paths,
    scan: () => scan(colors, ["colors"]),
    examples: examples("colors", ["colors"]),
  },
  motion: {
    why: "movement on hover, press or focus; feedback is color-only",
    paths: motion.paths,
    scan: () => scan(motion, ["motion"]),
    examples: examples("motion", ["motion"]),
  },
  labels: {
    why: "mono or spaced-out uppercase labels; use type.label or type.small",
    paths: labels.paths,
    scan: () => scan(labels, ["labels"]),
    examples: [...examples("labels", ["labels"]), ...pages("labels", ["labels"]), ...pages("above-h1", ["above-h1"])],
  },
  scale: {
    why: "off the token set (spacing, type, radius, shadow)",
    paths: scale.paths,
    scan: () => scan(scale, ["scale", "scale-names", "radius-nesting"]),
    examples: ["scale-failing.css", "scale-passing.css"].map((file): Example => ({
      kind: "source",
      file,
      rules: ["scale"],
    })),
  },
  classes: {
    why: "classes Tailwind generates nothing for",
    paths: classScopes.flatMap((target) => [...target.paths, ...target.stylesheet, ...target.defines]),
    scan: async () => [...new Set((await Promise.all(classScopes.map((target) => scan(target, ["classes"])))).flat())],
    examples: [],
  },
  "primitive-copy": {
    why: "copies of a kit family's primitive; compose the primitive",
    paths: [...new Set(classScopes.flatMap((target) => target.paths))],
    scan: async () => [
      ...new Set((await Promise.all(classScopes.map((target) => scan(target, ["primitive-copy"])))).flat()),
    ],
    examples: examples("primitive-copy", ["primitive-copy"]),
  },
  wrapper: {
    why: "components that only re-render one kit component; compose it directly",
    paths: wrapperScope.paths,
    scan: () => scan(wrapperScope, ["wrapper"]),
    examples: examples("wrapper", ["wrapper"]),
  },
  "grey-surface": {
    why: "ad-hoc card fills; compose Card, Glass or OutlineCard",
    paths: greyScope.paths,
    scan: () => scan(greyScope, ["grey-surface"]),
    examples: examples("grey-surface", ["grey-surface"]),
  },
  comments: {
    why: "comments or suppressions",
    paths: comments.paths,
    scan: () => scanPaths(comments, comments.paths, ["comments", "suppressions"]),
    examples: ["comments-failing.ts", "comments-passing.ts"].map((file): Example => ({
      kind: "source",
      file,
      rules: ["comments", "suppressions"],
    })),
  },
  i18n: {
    why: "text, direction, formatting or links that ignore the locale",
    paths: [...i18nKit.paths, ...i18nCore.paths, ...i18nStarters.paths],
    scan: async () => [
      ...(await scan(i18nKit, i18nRules)),
      ...(await scan(i18nCore, ["intl", "locale-links"])),
      ...(await scan(i18nStarters, starterRules)),
    ],
    examples: examples("i18n", i18nRules),
  },
  naming: {
    why: "kicker or eyebrow labels above a heading",
    paths: [],
    scan: async () => {
      const files = tracked(["."]).filter((file) => namingSource.test(file) && !isStock(file));
      const contents = await Promise.all(files.map((file) => readCached(at(file))));
      return files.flatMap((file, index) => scanNamingFile(file, contents[index] ?? ""));
    },
    examples: [],
  },
  conventions: {
    why: "convention breaks",
    paths: [],
    scan: async () => {
      const all = tracked(["."]);
      const lockFindings = all
        .filter((file) => lockfiles.has(file.split("/").at(-1) ?? ""))
        .map((file) => `${file}  bun only: bun.lock is the only lockfile; delete it`);
      const sourceFiles = all.filter((file) => source.test(file));
      const contents = await Promise.all(sourceFiles.map((file) => readCached(at(file))));
      const sourceFindings = sourceFiles.flatMap((file, index) => scanConventionFile(file, contents[index] ?? ""));
      return [...lockFindings, ...sourceFindings];
    },
    examples: [],
  },
} satisfies Record<string, Check>;

type Name = keyof typeof checks;
const isName = (name: string): name is Name => Object.hasOwn(checks, name);

async function selfTest(example: Example): Promise<string[]> {
  const path = at(`scripts/examples/${example.file}`);
  const found =
    example.kind === "html"
      ? await checkHtml(path, { rules: example.rules, cache: scanCache })
      : await checkSource([path], { rules: example.rules, cache: scanCache });
  if (example.file.includes("-passing")) return found.map((f) => `${example.file} should pass: ${line(f)}`);
  return example.rules
    .filter((rule) => !found.some((f) => f.rule === rule))
    .map((rule) => `${example.file} no longer trips ${rule}`);
}

async function run(name: Name): Promise<boolean> {
  const check: Check = checks[name];
  const missing = check.paths
    .filter((path) => !existsSync(path))
    .map((path) => `${relative(root, path)} is missing; the check no longer covers it`);
  const tested = await Promise.all(check.examples.map(selfTest));
  const problems = [...missing, ...tested.flat(), ...(await check.scan())];
  if (!problems.length) return true;
  if (check.report === true) {
    console.warn(`${name}: ${problems.length} ${check.why}`);
    for (const problem of problems) console.warn(`  warning: ${problem}`);
    return true;
  }
  console.error(`${name}: ${problems.length} ${check.why}`);
  for (const problem of problems) console.error(`  ${problem}`);
  return false;
}

const asked = process.argv.slice(2);
const unknown = asked.filter((name) => !isName(name));
if (unknown.length) throw new Error(`Unknown check: ${unknown.join(", ")}. Known: ${Object.keys(checks).join(", ")}`);
const names = asked.filter(isName);
const selected = names.length ? names : Object.keys(checks).filter(isName);
const results = await Promise.all(selected.map(run));
if (results.includes(false)) process.exit(1);
console.log(`brand lint ok: ${selected.join(", ")}`);
