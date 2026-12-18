import AxeBuilder from "@axe-core/playwright";
import { chromium, type Browser, type Page } from "playwright";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { lightWaivers } from "../packages/brand-core/src/color.ts";

type Mode = "light" | "dark" | "rtl";
type AxeNode = { target: unknown[]; any?: { data?: { fgColor?: string; bgColor?: string } | null }[] };
type AxeViolation = { id: string; impact?: string | null; nodes: AxeNode[] };
type Finding = { id: string; impact: string; page: string; mode: Mode; selector: string };
type Outcome = { findings: Finding[]; errors: string[] };
type Server = { base: string; stop: () => void };

const root = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
const SERVE = "--serve";
const distFlag = args.indexOf("--dist");
const distArg = distFlag === -1 ? join(root, "apps/site/dist") : args[distFlag + 1];
if (!distArg) throw new Error("--dist needs a directory");
const dist = resolve(distArg);
const skipBuild = args.includes("--no-build") || distFlag !== -1;
const CONCURRENCY = 4;
const BUILD_ATTEMPTS = 3;
const MODES: Mode[] = ["light", "dark", "rtl"];
const GATED = new Set(["critical", "serious"]);
const IMPACT_ORDER = ["critical", "serious", "moderate", "minor", "waived", "unknown"];
const ROUTE_PATTERNS = ["docs/components/*/index.html", "docs/foundations/*/index.html", "blocks/*/*/index.html"];
const SHOWN_SELECTORS = 3;
const REFRESH_TAG = /<meta[^>]*http-equiv=["']refresh["'][^>]*>/i;
const REFRESH_TARGET = /url=([^"'\s>]+)/i;
const PALETTE_FILES = ["packages/brand-core/palette.css", "packages/brand-core/system.css"];

async function build(): Promise<void> {
  for (let attempt = 1; attempt <= BUILD_ATTEMPTS; attempt++) {
    const proc = Bun.spawn(["bun", "run", "--filter", "brand-site", "build"], {
      cwd: root,
      stdout: "inherit",
      stderr: "inherit",
    });
    if ((await proc.exited) === 0) return;
    if (attempt < BUILD_ATTEMPTS) {
      console.warn(`apps/site build failed (attempt ${attempt}); retrying in 10s`);
      await Bun.sleep(10000);
    }
  }
  throw new Error("apps/site build failed");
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
    console.warn(`${route} is a redirect stub; auditing ${targetRoute} instead`);
    routes.add(targetRoute);
  }
  return [...routes].sort();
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
    html.setAttribute("dir", m === "rtl" ? "rtl" : "ltr");
  }, mode);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

function impactOf(violation: AxeViolation, node: AxeNode, mode: Mode, waivers: Set<string>): string {
  const impact = violation.impact ?? "unknown";
  if (violation.id !== "color-contrast" || mode === "dark") return impact;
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

async function hydrateIslands(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((done) => setTimeout(done, 60));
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
  const findings: Finding[] = [];
  for (const mode of MODES) {
    await applyMode(page, mode);
    const results = await new AxeBuilder({ page }).analyze();
    const violations: AxeViolation[] = results.violations;
    findings.push(...toFindings(label, mode, violations, waivers));
  }
  return findings;
}

async function auditRoute(browser: Browser, base: string, route: string, waivers: Set<string>): Promise<Outcome> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await context.newPage();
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
  } finally {
    await context.close();
  }
}

function report(findings: Finding[]): number {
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
    const [impact = "", id = ""] = key.split("\t");
    const isGated = GATED.has(impact);
    if (isGated) gated += items.length;
    const writer = isGated ? console.error : console.warn;
    const pages = new Map<string, Finding[]>();
    for (const item of items) pages.set(item.page, [...(pages.get(item.page) ?? []), item]);
    writer(`${isGated ? "FAIL" : "warn"} ${impact} ${id}: ${items.length} node(s) on ${pages.size} page(s)`);
    for (const [page, pageItems] of pages) {
      const modes = MODES.filter((mode) => pageItems.some((item) => item.mode === mode)).join(",");
      const selectors = [...new Set(pageItems.map((item) => item.selector))];
      const shown = selectors.slice(0, SHOWN_SELECTORS).join(" | ");
      const more = selectors.length > SHOWN_SELECTORS ? ` (+${selectors.length - SHOWN_SELECTORS} more)` : "";
      writer(`    ${page} [${modes}] ${pageItems.length} node(s): ${shown}${more}`);
    }
  }
  return gated;
}

async function startServer(): Promise<Server> {
  const proc = Bun.spawn(["bun", fileURLToPath(import.meta.url), SERVE, "--dist", dist], {
    stdout: "pipe",
    stderr: "inherit",
  });
  const stop = () => proc.kill();
  process.once("exit", stop);
  try {
    const decoder = new TextDecoder();
    let text = "";
    for await (const chunk of proc.stdout) {
      text += decoder.decode(chunk, { stream: true });
      const port = text.match(/^PORT=(\d+)$/m)?.[1];
      if (port) return { base: `http://127.0.0.1:${port}`, stop };
    }
    throw new Error("static server exited before reporting a port");
  } catch (error) {
    stop();
    throw error;
  }
}

function launchBrowser(): Promise<Browser> {
  return chromium.launch().catch(() => chromium.launch({ channel: "chrome" }));
}

async function auditAll(browser: Browser, base: string, routes: string[], waivers: Set<string>): Promise<Outcome[]> {
  const outcomes: Outcome[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, routes.length) }, async () => {
      for (let route = routes[next++]; route; route = routes[next++]) {
        outcomes.push(await auditRoute(browser, base, route, waivers));
      }
    }),
  );
  return outcomes;
}

async function main(): Promise<void> {
  if (!skipBuild) await build();
  const routes = await collectRoutes();
  const waivers = await loadWaivers();
  const server = await startServer();
  let outcomes: Outcome[] = [];
  let browser: Browser | undefined;
  try {
    browser = await launchBrowser();
    outcomes = await auditAll(browser, server.base, routes, waivers);
  } finally {
    await browser?.close();
    server.stop();
  }

  const findings = outcomes.flatMap((outcome) => outcome.findings);
  const errors = outcomes.flatMap((outcome) => outcome.errors);
  const gatedCount = report(findings);
  const warnCount = findings.length - gatedCount;
  if (errors.length > 0) {
    console.error(`FAIL audit did not complete for ${errors.length} page(s):`);
    for (const error of errors) console.error(`    ${error}`);
  }
  console.log(
    `check:a11y: ${routes.length} pages x ${MODES.length} modes, ${gatedCount} serious/critical, ${warnCount} moderate/minor/waived, ${errors.length} page(s) not audited`,
  );
  if (gatedCount > 0 || errors.length > 0) process.exit(1);
}

if (args[0] === SERVE) {
  const server = serveDist();
  console.log(`PORT=${server.port}`);
} else {
  await main();
}
