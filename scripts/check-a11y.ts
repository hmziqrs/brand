import axe, { type AxeResults, type ElementContext, type RunOptions } from "axe-core";
import { Window as HappyWindow } from "happy-dom";
import type { Browser, Page } from "playwright";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { lightWaivers } from "../packages/brand-core/src/color.ts";

type Mode = "static" | "light" | "dark";
type AxeNode = { target: unknown[]; html?: string; any?: { data?: { fgColor?: string; bgColor?: string } | null }[] };
type AxeViolation = { id: string; impact?: string | null; nodes: AxeNode[] };
type Finding = { id: string; impact: string; page: string; mode: Mode; selector: string };
type Outcome = { findings: Finding[]; errors: string[] };
type Server = { base: string; stop: () => void };

const root = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
const SERVE = "--serve";
const browserMode = args.includes("--browser");
const changedOnly = args.includes("--changed");
const distFlag = args.indexOf("--dist");
const distArg = distFlag === -1 ? join(root, "apps/site/dist") : args[distFlag + 1];
if (!distArg) throw new Error("--dist needs a directory");
const dist = resolve(distArg);
const skipBuild = args.includes("--no-build") || distFlag !== -1;
const shardArg = args.find((arg) => arg.startsWith("--shard="));
const CONCURRENCY = Math.min(8, Math.max(4, cpus().length));
const STATIC_SHARDS = Math.min(6, Math.max(2, cpus().length));
const BROWSER_MODES: Mode[] = ["light", "dark"];
const GATED = new Set(["critical", "serious"]);
const IMPACT_ORDER = ["critical", "serious", "moderate", "minor", "ssr-warn", "waived", "unknown"];
const ROUTE_PATTERNS = ["docs/components/*/index.html", "docs/foundations/*/index.html", "blocks/*/*/index.html"];
const SHOWN_SELECTORS = 3;
const SHOWN_WARN_PAGES = 3;
const UNHYDRATED_SSR_SELECTOR = /data-sw-|data-slot="slider-thumb"|\bcn-input-otp\b|#bits-/;
const REFRESH_TAG = /<meta[^>]*http-equiv=["']refresh["'][^>]*>/i;
const REFRESH_TARGET = /url=([^"'\s>]+)/i;
const PALETTE_FILES = ["packages/brand-core/palette.css", "packages/brand-core/system.css"];
const GLOBAL_A11Y_PATHS = ["packages/brand-core/", "apps/site/src/layouts/", "apps/site/src/styles/"];
const STATIC_RUN_OPTIONS: RunOptions = {
  iframes: false,
  rules: {
    "color-contrast": { enabled: false },
    "color-contrast-enhanced": { enabled: false },
    "link-in-text-block": { enabled: false },
    "scrollable-region-focusable": { enabled: false },
    "target-size": { enabled: false },
  },
};

const SITE_HASH_FILE = join(root, "apps/site/node_modules/.a11y-dist-hash");
const STATIC_CACHE_FILE = join(root, "apps/site/node_modules/.a11y-static-cache.json");
const SITE_INPUTS = [
  "apps/site",
  "packages/brand-core/dist",
  "packages/brand-core/theme.css",
  "packages/brand-core/palette.css",
  "packages/brand-core/system.css",
  "packages/brand-core/prose.css",
  "packages/brand-core/glass.css",
  "packages/brand-core/materials.css",
  "packages/brand-core/logo.css",
  "packages/brand-core/book.css",
  "packages/brand-core/rings.css",
  "packages/brand-core/footer-veil.css",
  "packages/brand-core/resolve-title.css",
  "packages/brand-core/sources.css",
  "packages/brand-core/messages",
  "packages/brand-core/assets",
  "packages/brand-astro/src",
  "packages/brand-astro/dist",
  "packages/brand-svelte/dist",
  "packages/brand-roster",
  "i18n",
  "bun.lock",
  "package.json",
];
const SKIP_DIRS = new Set(["dist", "dist.next", "dist.old", "node_modules", ".astro", "test", "cache"]);
const SKIP_SUFFIXES = [".test.ts", ".test.js", ".spec.ts", ".spec.js", ".tsbuildinfo"];

function* walkInputs(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const rel = relative(root, path).split(sep).join("/");
      if (rel === "apps/site/src/paraglide" || rel === "i18n/paraglide") continue;
      yield* walkInputs(path);
    } else if (!SKIP_SUFFIXES.some((suffix) => entry.name.endsWith(suffix))) {
      yield path;
    }
  }
}

function siteInputHash(): string {
  const files = SITE_INPUTS.flatMap((input) => {
    const path = join(root, input);
    const stats = statSync(path, { throwIfNoEntry: false });
    if (stats === undefined) return [];
    return stats.isDirectory() ? [...walkInputs(path)] : [path];
  })
    .map((file) => [relative(root, file).split(sep).join("/"), file] as const)
    .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const hash = createHash("sha256");
  for (const [name, file] of files) {
    hash.update(name).update("\0").update(readFileSync(file)).update("\0");
  }
  return hash.digest("hex");
}

function hasCachedSiteDist(): boolean {
  return existsSync(join(dist, "index.html")) && existsSync(join(dist, "docs"));
}

async function build(): Promise<string> {
  if (process.env.BRAND_ALREADY_BUILT !== "1") {
    const ensure = Bun.spawn(["bun", join(root, "scripts/ensure-built.ts")], {
      cwd: root,
      stdout: "inherit",
      stderr: "inherit",
    });
    if ((await ensure.exited) !== 0) throw new Error("ensure-built failed");
  }
  const hash = siteInputHash();
  const cached = existsSync(SITE_HASH_FILE) ? readFileSync(SITE_HASH_FILE, "utf8").trim() : "";
  if (cached === hash && hasCachedSiteDist()) {
    console.log("check:a11y: reusing cached apps/site/dist");
    return hash;
  }
  const proc = Bun.spawn(["bun", "run", "--filter", "brand-site", "build"], {
    cwd: root,
    env: { ...process.env, BRAND_ALREADY_BUILT: "1" },
    stdout: "inherit",
    stderr: "inherit",
  });
  if ((await proc.exited) !== 0) throw new Error("apps/site build failed");
  const afterHash = siteInputHash();
  if (afterHash === hash) {
    mkdirSync(dirname(SITE_HASH_FILE), { recursive: true });
    writeFileSync(SITE_HASH_FILE, `${hash}\n`);
  }
  return afterHash;
}

function changedFiles(): string[] {
  const tracked = Bun.spawnSync(["git", "diff", "--name-only", "HEAD"], { cwd: root }).stdout.toString();
  const untracked = Bun.spawnSync(["git", "ls-files", "--others", "--exclude-standard"], {
    cwd: root,
  }).stdout.toString();
  return [...new Set([...tracked.split("\n"), ...untracked.split("\n")].map((line) => line.trim()).filter(Boolean))];
}

function filterChangedRoutes(routes: string[]): string[] {
  const files = changedFiles();
  if (files.length === 0) return [];
  if (files.some((file) => GLOBAL_A11Y_PATHS.some((prefix) => file.startsWith(prefix)))) return routes;
  const slugs = new Set<string>();
  for (const file of files) {
    const match = /([^/]+)\.(?:astro|svelte|md|mdx)$/.exec(file);
    if (match?.[1] && match[1] !== "index") slugs.add(match[1].toLowerCase());
    const dirMatch = /(?:demos|components|foundations|blocks)\/(?:[^/]+\/)?([^/]+)\//.exec(file);
    if (dirMatch?.[1]) slugs.add(dirMatch[1].toLowerCase());
  }
  if (slugs.size === 0) return routes;
  return routes.filter((route) => [...slugs].some((slug) => route.toLowerCase().includes(`/${slug}/`)));
}

async function collectRoutes(): Promise<string[]> {
  const candidates: string[] = [];
  for (const pattern of ROUTE_PATTERNS) {
    for await (const file of new Bun.Glob(pattern).scan({ cwd: dist })) candidates.push(`/${dirname(file)}/`);
  }
  if (candidates.length === 0) throw new Error(`no component, foundation or block pages under ${dist}`);
  const routes = new Set<string>();
  for (const route of candidates) {
    const html = await Bun.file(join(dist, route, "index.html")).text();
    const tag = html.match(REFRESH_TAG)?.[0];
    if (!tag) {
      routes.add(route);
      continue;
    }
    const target = tag.match(REFRESH_TARGET)?.[1];
    if (!target) throw new Error(`${route} is a meta refresh stub without a url`);
    const pathname = new URL(target, `http://localhost${route}`).pathname;
    const targetRoute = pathname.endsWith("/") ? pathname : `${pathname}/`;
    if (!(await Bun.file(join(dist, targetRoute, "index.html")).exists())) {
      throw new Error(`${route} refreshes to ${target}, which has no page in the build`);
    }
    routes.add(targetRoute);
  }
  const sorted = [...routes].sort();
  return changedOnly ? filterChangedRoutes(sorted) : sorted;
}

async function loadWaivers(): Promise<Set<string>> {
  const css = (await Promise.all(PALETTE_FILES.map((path) => Bun.file(join(root, path)).text()))).join("\n");
  return new Set(lightWaivers(css).map((waiver) => `${waiver.fg.toLowerCase()}|${waiver.bg.toLowerCase()}`));
}

function serveDist(): ReturnType<typeof Bun.serve> {
  return Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const pathname = decodeURIComponent(new URL(request.url).pathname);
      const candidates = pathname.endsWith("/") ? [`${pathname}index.html`] : [pathname, `${pathname}/index.html`];
      for (const candidate of candidates) {
        const path = resolve(join(dist, candidate));
        if (!path.startsWith(dist + sep)) continue;
        const file = Bun.file(path);
        if (await file.exists()) return new Response(file);
      }
      return new Response("not found", { status: 404 });
    },
  });
}

async function applyMode(page: Page, mode: Mode): Promise<void> {
  const dark = mode === "dark";
  await page.emulateMedia({ colorScheme: dark ? "dark" : "light", reducedMotion: "reduce" });
  await page.evaluate((m) => {
    const html = document.documentElement;
    if ((window as Window & { __brandTheme?: unknown }).__brandTheme) {
      document.dispatchEvent(new CustomEvent("brand:theme-set", { detail: { mode: m === "dark" ? "dark" : "light" } }));
    }
    html.classList.toggle("dark", m === "dark");
    html.classList.remove("light");
    html.style.colorScheme = m === "dark" ? "dark" : "light";
  }, mode);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

function isUnhydratedSsr(node: AxeNode): boolean {
  const selector = node.target.map(String).join(" ");
  return UNHYDRATED_SSR_SELECTOR.test(selector) || UNHYDRATED_SSR_SELECTOR.test(node.html ?? "");
}

function impactOf(violation: AxeViolation, node: AxeNode, mode: Mode, waivers: Set<string>): string {
  const impact = violation.impact ?? "unknown";
  if (mode === "static") return GATED.has(impact) && isUnhydratedSsr(node) ? "ssr-warn" : impact;
  if (violation.id !== "color-contrast" || mode !== "light") return impact;
  const data = node.any?.[0]?.data;
  const pair = `${data?.fgColor?.toLowerCase()}|${data?.bgColor?.toLowerCase()}`;
  return waivers.has(pair) ? "waived" : impact;
}

function toFindings(route: string, mode: Mode, violations: AxeViolation[], waivers: Set<string>): Finding[] {
  return violations.flatMap((violation) =>
    violation.nodes.map((node) => ({
      id: violation.id,
      impact: impactOf(violation, node, mode, waivers),
      page: route,
      mode,
      selector: node.target.map(String).join(" ").slice(0, 200),
    })),
  );
}

const STATIC_SCHEMA = `${axe.version}:${JSON.stringify(STATIC_RUN_OPTIONS)}`;

function staticCacheKey(hash: string): string {
  return `${hash}:${STATIC_SCHEMA}`;
}

type RouteCacheEntry = { htmlHash: string; outcome: Outcome };
type StaticCache = {
  key: string;
  schema?: string;
  routes: number;
  outcomes: Outcome[];
  byRoute?: Record<string, RouteCacheEntry>;
};

function readRawStaticCache(): StaticCache | undefined {
  if (distFlag !== -1 || changedOnly || process.env.BRAND_NO_CACHE === "1" || !existsSync(STATIC_CACHE_FILE))
    return undefined;
  try {
    return JSON.parse(readFileSync(STATIC_CACHE_FILE, "utf8")) as StaticCache;
  } catch {
    return undefined;
  }
}

function readStaticCache(key: string): StaticCache | undefined {
  const parsed = readRawStaticCache();
  return parsed?.key === key ? parsed : undefined;
}

function readRouteCache(): Record<string, RouteCacheEntry> {
  const parsed = readRawStaticCache();
  return parsed?.schema === STATIC_SCHEMA && parsed.byRoute ? parsed.byRoute : {};
}

function writeStaticCache(
  key: string,
  routes: number,
  outcomes: Outcome[],
  byRoute?: Record<string, RouteCacheEntry>,
): void {
  if (distFlag !== -1 || changedOnly || process.env.BRAND_NO_CACHE === "1") return;
  mkdirSync(dirname(STATIC_CACHE_FILE), { recursive: true });
  writeFileSync(STATIC_CACHE_FILE, JSON.stringify({ key, schema: STATIC_SCHEMA, routes, outcomes, byRoute }));
}

function hashHtml(html: string): string {
  return createHash("sha256").update(html).digest("hex");
}

async function auditStaticRoute(win: HappyWindow, route: string, waivers: Set<string>): Promise<Outcome> {
  const html = await Bun.file(join(dist, route, "index.html")).text();
  try {
    win.document.open();
    win.document.write(html);
    win.document.close();
    // why: happy-dom does not apply UA display:none to [hidden] without stylesheets, causing axe to audit hidden inputs.
    for (const el of win.document.querySelectorAll("[hidden]")) el.remove();
    const results: AxeResults = await axe.run(
      win.document.documentElement as unknown as ElementContext,
      STATIC_RUN_OPTIONS,
    );
    return { findings: toFindings(route, "static", results.violations, waivers), errors: [] };
  } catch (error) {
    return { findings: [], errors: [`${route}: ${String(error).split("\n")[0]}`] };
  }
}

function parseShard(raw: string): { index: number; total: number } {
  const match = /^--shard=(\d+)\/(\d+)$/.exec(raw);
  const index = Number(match?.[1]);
  const total = Number(match?.[2]);
  if (!match || total < 1 || index < 0 || index >= total) throw new Error(`Invalid shard: ${raw}`);
  return { index, total };
}

function selectShard(routes: string[], index: number, total: number): string[] {
  return routes.filter((_, routeIndex) => routeIndex % total === index);
}

const routesEnv = process.env.A11Y_ROUTES;

async function runStaticShard(index: number, total: number, subset?: string[]): Promise<Outcome[]> {
  const cmd = [process.execPath, fileURLToPath(import.meta.url), "--no-build", `--shard=${index}/${total}`];
  if (distFlag !== -1) cmd.push("--dist", dist);
  if (changedOnly) cmd.push("--changed");
  const env = subset ? { ...process.env, A11Y_ROUTES: JSON.stringify(subset) } : process.env;
  const proc = Bun.spawn(cmd, { cwd: root, env, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (code !== 0) throw new Error(`a11y shard ${index}/${total} failed (exit ${code}): ${stderr}`);
  return JSON.parse(stdout) as Outcome[];
}

async function auditStaticLocal(routes: string[], waivers: Set<string>): Promise<Outcome[]> {
  const win = new HappyWindow({
    url: "http://127.0.0.1/",
    settings: {
      disableJavaScriptFileLoading: true,
      disableCSSFileLoading: true,
      disableJavaScriptEvaluation: true,
      disableIframePageLoading: true,
      handleDisabledFileLoadingAsSuccess: true,
    },
  });
  const outcomes: Outcome[] = [];
  try {
    for (const route of routes) outcomes.push(await auditStaticRoute(win, route, waivers));
  } finally {
    await win.happyDOM.close();
  }
  return outcomes;
}

async function runPendingStatic(pendingRoutes: string[], waivers: Set<string>): Promise<Outcome[]> {
  const shardCount = Math.min(STATIC_SHARDS, pendingRoutes.length);
  if (shardCount <= 1 || pendingRoutes.length <= 4) return auditStaticLocal(pendingRoutes, waivers);
  const shards = await Promise.all(
    Array.from({ length: shardCount }, (_, index) => runStaticShard(index, shardCount, pendingRoutes)),
  );
  const fresh: Outcome[] = [];
  for (let i = 0; i < pendingRoutes.length; i++) {
    const outcome = shards[i % shardCount]?.[Math.floor(i / shardCount)];
    if (outcome !== undefined) fresh.push(outcome);
  }
  return fresh;
}

async function auditAllStatic(
  routes: string[],
  waivers: Set<string>,
): Promise<{ outcomes: Outcome[]; byRoute: Record<string, RouteCacheEntry> }> {
  const prevByRoute = readRouteCache();
  const routeHashes = await Promise.all(
    routes.map(async (route) => ({
      route,
      htmlHash: hashHtml(await Bun.file(join(dist, route, "index.html")).text()),
    })),
  );
  const outcomes: (Outcome | undefined)[] = new Array(routes.length);
  const pending: { route: string; index: number }[] = [];
  for (let i = 0; i < routeHashes.length; i++) {
    const entry = routeHashes[i];
    if (!entry) continue;
    const hit = prevByRoute[entry.route];
    if (hit && hit.htmlHash === entry.htmlHash) outcomes[i] = hit.outcome;
    else pending.push({ route: entry.route, index: i });
  }
  if (pending.length > 0) {
    const fresh = await runPendingStatic(
      pending.map((item) => item.route),
      waivers,
    );
    for (let i = 0; i < pending.length; i++) {
      const target = pending[i];
      if (target) outcomes[target.index] = fresh[i];
    }
  }
  const byRoute: Record<string, RouteCacheEntry> = {};
  for (let i = 0; i < routeHashes.length; i++) {
    const entry = routeHashes[i];
    const outcome = outcomes[i];
    if (entry && outcome) byRoute[entry.route] = { htmlHash: entry.htmlHash, outcome };
  }
  return { outcomes: outcomes.filter((item): item is Outcome => item !== undefined), byRoute };
}

async function hydrateIslands(page: Page): Promise<void> {
  const pending = await page.evaluate(() => document.querySelector("astro-island[ssr]") !== null);
  if (!pending) return;
  await page.evaluate(async () => {
    const step = Math.max(window.innerHeight, 600);
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((done) => setTimeout(done, 15));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(
    () => [...document.querySelectorAll("astro-island[ssr]")].every((island) => island.getClientRects().length === 0),
    undefined,
    { timeout: 15000 },
  );
}

function selectSvelteKit(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const switches = [...document.querySelectorAll<HTMLButtonElement>("[data-role=kit] button[data-value=svelte]")];
    for (const button of switches) button.click();
    return switches.length > 0;
  });
}

async function auditMode(page: Page, label: string, waivers: Set<string>): Promise<Finding[]> {
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const findings: Finding[] = [];
  for (const mode of BROWSER_MODES) {
    await applyMode(page, mode);
    const results = await new AxeBuilder({ page }).analyze();
    const violations: AxeViolation[] = results.violations;
    findings.push(...toFindings(label, mode, violations, waivers));
  }
  return findings;
}

async function auditRouteOnPage(page: Page, base: string, route: string, waivers: Set<string>): Promise<Outcome> {
  try {
    const response = await page.goto(base + route, { waitUntil: "load", timeout: 60000 });
    if (!response?.ok()) return { findings: [], errors: [`${route}: HTTP ${response?.status() ?? "no response"}`] };
    await page.addStyleTag({
      content: "*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; }",
    });
    await hydrateIslands(page);
    const findings = await auditMode(page, route, waivers);
    if (await selectSvelteKit(page)) {
      await hydrateIslands(page);
      findings.push(...(await auditMode(page, `${route} (svelte)`, waivers)));
    }
    return { findings, errors: [] };
  } catch (error) {
    return { findings: [], errors: [`${route}: ${String(error).split("\n")[0]}`] };
  }
}

function printRuleGroup(key: string, items: Finding[], modes: Mode[]): boolean {
  const [impact = "", id = ""] = key.split("\t");
  const isGated = GATED.has(impact);
  const writer = isGated ? console.error : console.warn;
  const pages = new Map<string, Finding[]>();
  for (const item of items) pages.set(item.page, [...(pages.get(item.page) ?? []), item]);
  writer(`${isGated ? "FAIL" : "warn"} ${impact} ${id}: ${items.length} node(s) on ${pages.size} page(s)`);
  const pageEntries = [...pages.entries()];
  const shownPages = isGated ? pageEntries : pageEntries.slice(0, SHOWN_WARN_PAGES);
  for (const [page, pageItems] of shownPages) {
    const seenModes = modes.filter((mode) => pageItems.some((item) => item.mode === mode)).join(",");
    const selectors = [...new Set(pageItems.map((item) => item.selector))];
    const shown = selectors.slice(0, SHOWN_SELECTORS).join(" | ");
    const more = selectors.length > SHOWN_SELECTORS ? ` (+${selectors.length - SHOWN_SELECTORS} more)` : "";
    writer(`    ${page} [${seenModes}] ${pageItems.length} node(s): ${shown}${more}`);
  }
  if (!isGated && pageEntries.length > SHOWN_WARN_PAGES) {
    writer(`    ... +${pageEntries.length - SHOWN_WARN_PAGES} more page(s)`);
  }
  return isGated;
}

function report(findings: Finding[], modes: Mode[]): number {
  const byRule = new Map<string, Finding[]>();
  for (const finding of findings) {
    const key = `${finding.impact}\t${finding.id}`;
    byRule.set(key, [...(byRule.get(key) ?? []), finding]);
  }
  const ordered = [...byRule.entries()].sort(([a], [b]) => {
    const [impactA = "", idA = ""] = a.split("\t");
    const [impactB = "", idB = ""] = b.split("\t");
    return IMPACT_ORDER.indexOf(impactA) - IMPACT_ORDER.indexOf(impactB) || idA.localeCompare(idB);
  });
  let gated = 0;
  for (const [key, items] of ordered) {
    if (printRuleGroup(key, items, modes)) gated += items.length;
  }
  return gated;
}

function startServer(): Server {
  const server = serveDist();
  return { base: `http://127.0.0.1:${server.port}`, stop: () => void server.stop(true) };
}

async function launchBrowser(): Promise<Browser> {
  const { chromium } = await import("playwright");
  return chromium.launch().catch(() => chromium.launch({ channel: "chrome" }));
}

async function auditAllBrowser(
  browser: Browser,
  base: string,
  routes: string[],
  waivers: Set<string>,
): Promise<Outcome[]> {
  const outcomes: Outcome[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, routes.length) }, async () => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      try {
        const page = await context.newPage();
        for (let route = routes[next++]; route; route = routes[next++]) {
          outcomes.push(await auditRouteOnPage(page, base, route, waivers));
        }
      } finally {
        await context.close();
      }
    }),
  );
  return outcomes;
}

async function runBrowser(routes: string[], waivers: Set<string>): Promise<Outcome[]> {
  const server = startServer();
  let browser: Browser | undefined;
  try {
    browser = await launchBrowser();
    return await auditAllBrowser(browser, server.base, routes, waivers);
  } finally {
    await browser?.close();
    server.stop();
  }
}

function modeLabel(isCached: boolean): string {
  if (browserMode) return `browser (${BROWSER_MODES.length} modes)`;
  return isCached ? "static (cached)" : "static (non-browser)";
}

async function runAuditOutcomes(
  routes: string[],
): Promise<{ outcomes: Outcome[]; byRoute?: Record<string, RouteCacheEntry> }> {
  if (browserMode) return { outcomes: await runBrowser(routes, await loadWaivers()) };
  return auditAllStatic(routes, new Set<string>());
}

function summarizeOutcomes(outcomes: Outcome[], modes: Mode[], label: string, pageCount: number): boolean {
  const findings = outcomes.flatMap((outcome) => outcome.findings);
  const errors = outcomes.flatMap((outcome) => outcome.errors);
  const gatedCount = report(findings, modes);
  const warnCount = findings.length - gatedCount;
  if (errors.length > 0) {
    console.error(`FAIL audit did not complete for ${errors.length} page(s):`);
    for (const error of errors) console.error(`    ${error}`);
  }
  console.log(
    `check:a11y [${label}]: ${pageCount} pages, ${gatedCount} serious/critical, ${warnCount} moderate/minor/waived, ${errors.length} page(s) not audited`,
  );
  return gatedCount === 0 && errors.length === 0;
}

function maybeReadStaticCache(knownHash?: string): { key: string; cached: StaticCache | undefined } {
  if (browserMode || distFlag !== -1 || changedOnly) return { key: "", cached: undefined };
  const key = staticCacheKey(knownHash ?? siteInputHash());
  return { key, cached: readStaticCache(key) };
}

async function main(): Promise<void> {
  const builtHash = skipBuild ? undefined : await build();
  const { key: cacheKey, cached: cachedStatic } = maybeReadStaticCache(builtHash);
  const routes = cachedStatic ? [] : await collectRoutes();
  if (!cachedStatic && routes.length === 0) {
    console.log("check:a11y: 0 matching changed routes");
    return;
  }
  const modes: Mode[] = browserMode ? BROWSER_MODES : ["static"];
  const ran = cachedStatic
    ? { outcomes: cachedStatic.outcomes, byRoute: cachedStatic.byRoute }
    : await runAuditOutcomes(routes);
  const pageCount = cachedStatic ? cachedStatic.routes : routes.length;
  const ok = summarizeOutcomes(ran.outcomes, modes, modeLabel(cachedStatic !== undefined), pageCount);
  if (ok && cacheKey && !cachedStatic) writeStaticCache(cacheKey, routes.length, ran.outcomes, ran.byRoute);
  if (!ok) process.exit(1);
}

if (args[0] === SERVE) {
  const server = serveDist();
  console.log(`PORT=${server.port}`);
} else if (shardArg !== undefined) {
  const { index, total } = parseShard(shardArg);
  const allRoutes = routesEnv ? (JSON.parse(routesEnv) as string[]) : await collectRoutes();
  const routes = selectShard(allRoutes, index, total);
  console.log(JSON.stringify(await auditStaticLocal(routes, new Set<string>())));
} else {
  await main();
}
