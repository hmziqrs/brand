import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { readBuild } from "../build-files.ts";
import { findConfig, type LoadedConfig } from "../config.ts";
import { canonicalOf, pageOf } from "../rules/page.ts";
import { usageError, type Command } from "./command.ts";
import { buildDirOf, usesHmziqProfile } from "./doctor-site.ts";
import { installMessage, openBrowser, type Browser, type BrowserChoice } from "./review/browser.ts";
import { captureAll, views, type Capture, type CaptureJob } from "./review/capture.ts";
import { findPages, kindLabels, type Found, type PageKind } from "./review/pages.ts";
import type { Failure } from "./review/retry.ts";
import { serveBuild } from "./review/server.ts";
import { writeSheets, type Sheet, type SheetPart } from "./review/sheet.ts";

type Reference = { url: string; pages?: readonly PageKind[]; tiles?: number };

export const defaultReferences: readonly Reference[] = [
  { url: "https://blog.hmziq.rs" },
  { url: "https://brand.hmziq.rs", pages: ["home"], tiles: Number.POSITIVE_INFINITY },
];

const DEFAULT_MAX_TILES = 8;
const REFERENCE_TILES = 2;
const OWN_SITE = "site";

export const reviewUsage = `Usage: hmziq-brand review [options]

Screenshots the built site for someone to look at, next to sites that already look right.
It captures the home page, a docs page, the blog index, a blog post, the changelog and the 404,
at 1440 and 390 wide, in dark and light: viewport-sized tiles down each page, and the footer.
The second tile is taken after scrolling, so a header that is not sticky is missing from it.

Options:
  --url <url>        review a running or deployed site instead of the built folder
  --html <dir>       the built folder (default: the config's html folder, then ./dist or ./build)
  --path <path>      also capture this page (repeatable)
  --against <url>    compare with this site (repeatable)
                     hmziq profile default: ${defaultReferences.map(({ url }) => url).join(", ")}
                     (the last one for the landing page only, captured from top to bottom)
  --no-against       capture the site alone
  --max-tiles <n>    tiles per page, default ${DEFAULT_MAX_TILES}; the output says when a page has more
  --out <dir>        where images go, default a new temp folder; a folder you name gets its own .gitignore if it has none
  --browser <name>   playwright or agent-browser; default the first one installed
  -h, --help         show this

At 1440 it also measures headings and glass in the page.
A capture that fails is tried three times. The rest go on, and the output ends with those still missing.
Exit 1 when a page of the site scrolls sideways, logs a console error, has a heading with its text beside it,
has glass on the plain page or inside glass, or when a capture is missing. Exit 2 for usage errors or no browser.`;

type Options = {
  url?: string;
  html?: string;
  paths: readonly string[];
  against?: readonly string[];
  maxTiles: number;
  out?: string;
  browser?: BrowserChoice;
};
type Source = { base: string; built?: readonly string[]; origin?: string; close: () => void };
type Collected = { site: string; found: Found; tiles: number };

const isHttp = (url: string): boolean => /^https?:\/\//.test(url) && URL.canParse(url);
const withoutSlash = (url: string): string => url.replace(/\/+$/, "");

function parseCli(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      url: { type: "string" },
      html: { type: "string" },
      path: { type: "string", multiple: true, default: [] },
      against: { type: "string", multiple: true },
      "no-against": { type: "boolean", default: false },
      "max-tiles": { type: "string" },
      out: { type: "string" },
      browser: { type: "string" },
      help: { type: "boolean", short: "h", default: false },
    },
  }).values;
}

function checkAddresses(values: ReturnType<typeof parseCli>): void {
  const badUrl = [values.url, ...(values.against ?? [])].find((url) => url !== undefined && !isHttp(url));
  if (badUrl !== undefined) throw new Error(`Not an http(s) URL: ${badUrl}`);
  const badPath = values.path.find((path) => !path.startsWith("/"));
  if (badPath !== undefined) throw new Error(`--path must start with /: ${badPath}`);
}

function optionsOf(values: ReturnType<typeof parseCli>): Options {
  checkAddresses(values);
  const maxTiles = values["max-tiles"] === undefined ? DEFAULT_MAX_TILES : Number(values["max-tiles"]);
  if (!Number.isInteger(maxTiles) || maxTiles < REFERENCE_TILES)
    throw new Error(`--max-tiles must be a whole number of at least ${REFERENCE_TILES}`);
  const { browser } = values;
  if (browser !== undefined && browser !== "playwright" && browser !== "agent-browser")
    throw new Error("--browser must be playwright or agent-browser");
  const against = values["no-against"] ? [] : values.against;
  return {
    paths: values.path,
    maxTiles,
    ...(values.url !== undefined ? { url: withoutSlash(values.url) } : {}),
    ...(values.html !== undefined ? { html: values.html } : {}),
    ...(against !== undefined ? { against: against.map(withoutSlash) } : {}),
    ...(values.out !== undefined ? { out: values.out } : {}),
    ...(browser !== undefined ? { browser } : {}),
  };
}

async function sourceOf(options: Options, cwd: string, config: LoadedConfig | null): Promise<Source | undefined> {
  if (options.url !== undefined)
    return { base: options.url, origin: new URL(options.url).origin, close: () => undefined };
  const dir = options.html === undefined ? buildDirOf(cwd, config) : resolve(cwd, options.html);
  const build = dir === undefined ? undefined : readBuild(dir);
  const home = build?.fileFor("/");
  if (dir === undefined || build === undefined || home === undefined) return undefined;
  const canonical = canonicalOf(pageOf(dir, home, readFileSync(home, "utf8")));
  const basePath = canonical === undefined ? "" : withoutSlash(canonical.pathname);
  const server = await serveBuild(dir, basePath);
  return {
    base: `${server.origin}${basePath}`,
    built: build.pages.map((path) => `${basePath}${path}`),
    close: server.close,
    ...(canonical !== undefined ? { origin: canonical.origin } : {}),
  };
}

export function outputDir({ out: named }: Pick<Options, "out">, cwd: string): string {
  if (named === undefined) return mkdtempSync(join(tmpdir(), "hmziq-brand-review-"));
  const out = resolve(cwd, named);
  mkdirSync(out, { recursive: true });
  const ignoreFile = join(out, ".gitignore");
  if (!existsSync(ignoreFile) && !isIgnored(out)) writeFileSync(ignoreFile, "*\n");
  return out;
}

function isIgnored(dir: string): boolean {
  try {
    execFileSync("git", ["check-ignore", "-q", "."], { cwd: dir, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

async function referencesOf(options: Options, source: Source, hmziq: boolean): Promise<Collected[]> {
  const defaults = hmziq ? defaultReferences.filter(({ url }) => new URL(url).origin !== source.origin) : [];
  const wanted: readonly Reference[] = options.against?.map((url) => ({ url })) ?? defaults;
  const found = await Promise.all(
    wanted.map(async ({ url, pages: only, tiles = REFERENCE_TILES }): Promise<Collected[]> => {
      try {
        const pages = await findPages(url, undefined);
        if (!pages.usesKit && options.against === undefined) {
          console.error(
            `warning: skipped ${url}: its live pages do not use the brand kit yet. Pass --against to use it anyway.`,
          );
          return [];
        }
        const targets = pages.targets.filter(({ name }) => only?.some((kind) => kind === name) ?? true);
        return [{ site: new URL(url).host.replace(":", "-"), found: { ...pages, targets }, tiles }];
      } catch (error) {
        console.error(`warning: skipped ${url}: ${error instanceof Error ? error.message : String(error)}`);
        return [];
      }
    }),
  );
  return found.flat();
}

function jobsFor({ site, found, tiles }: Collected, out: string): CaptureJob[] {
  const dir = join(out, site);
  mkdirSync(dir, { recursive: true });
  return found.targets.flatMap((target) => views.map((view) => ({ site, target, view, dir, maxTiles: tiles })));
}

const sheetTitles: Readonly<Record<SheetPart, string>> = {
  header: "Header, next to the references: links, button, maker and height should match in kind",
  scrolled: "After scrolling: the header should still be there",
  footer: "Footer, next to the references: layout, backdrop and textured family marks",
};

const labelOf = (name: string): string => (Object.hasOwn(kindLabels, name) ? kindLabels[name as PageKind] : "Page");

function braced(paths: readonly string[]): string {
  const [first = ""] = paths;
  if (paths.length < 2) return first;
  const parts = paths.map((path) => path.split("-"));
  const shared = first.split("-").map((part, index) => {
    const values = [...new Set(parts.map((list) => list[index] ?? ""))];
    return values.length === 1 ? part : `{${values.join(",")}}`;
  });
  const combinations = shared.reduce((total, part) => total * (part.startsWith("{") ? part.split(",").length : 1), 1);
  return combinations === paths.length ? shared.join("-") : paths.join("\n  ");
}

function printSheets(sheets: readonly Sheet[]): void {
  for (const part of ["header", "scrolled", "footer"] as const) {
    const pages = new Map<string, string[]>();
    for (const sheet of sheets.filter((candidate) => candidate.part === part))
      pages.set(sheet.page, [...(pages.get(sheet.page) ?? []), sheet.path]);
    if (pages.size === 0) continue;
    console.log(`\n${sheetTitles[part]}`);
    for (const paths of pages.values()) console.log(`  ${braced(paths)}`);
  }
}

function tileRange(tiles: readonly string[]): string {
  const [first = ""] = tiles;
  const numbers = tiles.map((tile) => /-(\d+)\.png$/.exec(tile)?.[1] ?? "");
  return tiles.length < 2 ? first : first.replace(/-\d+\.png$/, `-{${numbers.join(",")},footer}.png`);
}

function printPages(heading: string, captures: readonly Capture[]): void {
  if (captures.length === 0) return;
  const pages = new Map<string, Capture[]>();
  for (const item of captures) {
    const { name, path } = item.shots.target;
    const title = `${labelOf(name)} (${path})`;
    pages.set(title, [...(pages.get(title) ?? []), item]);
  }
  console.log(`\n${heading}`);
  for (const [title, items] of pages) {
    console.log(`\n${title}`);
    for (const { shots, unseenTiles } of items) {
      const more = unseenTiles > 0 ? `  (${unseenTiles} more not taken; raise --max-tiles)` : "";
      console.log(`  ${tileRange(shots.tiles)}${more}`);
    }
  }
}

function printFailures(failures: readonly Failure[]): void {
  if (failures.length === 0) return;
  console.log(`\nNot captured after three tries (${failures.length}); run review again`);
  for (const { what, reason } of failures) console.log(`  ${what}: ${reason}`);
}

function printProblems(problems: readonly string[], complete: boolean): void {
  if (problems.length === 0) {
    if (!complete) return;
    console.log("\nNo sideways scrolling, console errors, split headings or glass on the plain page.");
    return;
  }
  console.log(`\nProblems (${problems.length})`);
  for (const problem of problems) console.log(`  ${problem}`);
}

const slug = (path: string): string => path.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "root";

async function reviewSite(browser: Browser, source: Source, options: Options, hmziq: boolean, out: string) {
  const found = await findPages(source.base, source.built);
  const extra = options.paths.map((path) => ({
    name: `path-${slug(path)}`,
    path,
    url: `${source.base}${path}`,
    notFound: false,
  }));
  const targets = [...found.targets, ...extra];
  const site: Collected = { site: OWN_SITE, found: { ...found, targets }, tiles: options.maxTiles };
  const references = await referencesOf(options, source, hmziq);
  const own = jobsFor(site, out);
  const names = new Set(own.map((job) => job.target.name));
  const theirs = references.flatMap((reference) => jobsFor(reference, out)).filter((job) => names.has(job.target.name));
  const { captures, failures } = await captureAll(browser, [...own, ...theirs]);
  const { sheets, failures: missingSheets } = await writeSheets(
    browser,
    out,
    captures.map((item) => item.shots),
  );
  const mine = captures.filter(({ shots }) => shots.site === OWN_SITE);
  const full = captures.filter(({ shots }) => shots.site !== OWN_SITE && shots.tiles.length > REFERENCE_TILES);
  console.log(`Images: ${out} (${browser.name})`);
  if (found.missing.length > 0)
    console.log(
      `Not on this site: ${found.missing.map((kind) => kindLabels[kind]).join(", ")}. Add others with --path.`,
    );
  printSheets(sheets);
  printPages("Tiles of each page, top to bottom; 02 is the first one after scrolling", mine);
  printPages("Reference landing page, top to bottom", full);
  const problems = mine.flatMap((item) => item.problems);
  const lost = [...failures, ...missingSheets];
  printProblems(problems, lost.length === 0);
  printFailures(lost);
  return problems.length + lost.length > 0 ? 1 : 0;
}

export async function runReview(argv: string[], cwd: string): Promise<number> {
  let options: Options;
  try {
    const values = parseCli(argv);
    if (values.help) {
      console.log(reviewUsage);
      return 0;
    }
    options = optionsOf(values);
  } catch (error) {
    return usageError(error, reviewUsage);
  }
  const config = await findConfig(cwd, cwd);
  const source = await sourceOf(options, cwd, config);
  if (source === undefined) {
    console.error("No built site found. Build it first, or pass --html <dir> or --url <url>.");
    return 2;
  }
  const browser = await openBrowser(cwd, options.browser);
  if (browser === undefined) {
    source.close();
    console.error(installMessage);
    return 2;
  }
  try {
    return await reviewSite(browser, source, options, usesHmziqProfile(config), outputDir(options, cwd));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  } finally {
    await browser.close();
    source.close();
  }
}

export const review: Command = {
  name: "review",
  summary: "screenshot the built site next to reference sites",
  usage: reviewUsage,
  run: runReview,
};
