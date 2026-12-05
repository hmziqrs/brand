// usage: bun run check:visual [Piece ...]. Servers: SVELTE_URL (5173), ASTRO_URL (4322). Exit 1 on drift, 2 if a server is unreachable.
import { chromium, type Browser, type Page } from "playwright";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

type Fixture = { props?: Record<string, unknown>; skip?: string; visual?: false };
type Theme = "dark" | "light";

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(root, "compare/visual");
const fixtures: Record<string, Fixture> = JSON.parse(readFileSync(join(root, "packages/brand-roster/markup-fixtures.json"), "utf8")).fixtures;

const SVELTE = process.env.SVELTE_URL ?? "http://localhost:5173";
const ASTRO = process.env.ASTRO_URL ?? "http://localhost:4322";
const themes: Theme[] = ["light", "dark"];
const widths = [360, 1280];
const THRESHOLD = 0.2;
const MAX_RATIO = 0.02;

const kebab = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

const names = process.argv.slice(2).map((arg) => {
  const name = Object.keys(fixtures).find((key) => key.toLowerCase() === arg.toLowerCase());
  if (!name) {
    console.error(`No fixture "${arg}" in packages/brand-roster/markup-fixtures.json.`);
    process.exit(1);
  }
  if (fixtures[name].skip) {
    console.error(`${name} is skipped in packages/brand-roster/markup-fixtures.json: ${fixtures[name].skip}`);
    process.exit(1);
  }
  return name;
});
const subjects = names.length ? names : Object.keys(fixtures).filter((name) => !fixtures[name].skip && fixtures[name].visual !== false);

async function reachable(url: string): Promise<boolean> {
  try {
    await fetch(url, { signal: AbortSignal.timeout(5000) });
    return true;
  } catch {
    return false;
  }
}

const servers = [
  { name: "Svelte", env: "SVELTE_URL", url: SVELTE },
  { name: "Astro", env: "ASTRO_URL", url: ASTRO },
];
for (const server of servers) {
  if (!(await reachable(`${server.url}/`))) {
    console.error(`check:visual: ${server.name} kit not reachable at ${server.url}. Start it, or point ${server.env} at a running server.`);
    process.exit(2);
  }
}

async function launch(): Promise<Browser> {
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    return await chromium.launch();
  } catch {
    return chromium.launch({ channel: "chrome" });
  }
}

function visualUrl(base: string, name: string): string {
  return `${base}/kit/visual/${encodeURIComponent(name)}`;
}

async function capture(browser: Browser, url: string, width: number): Promise<Record<Theme, PNG | null>> {
  const shots: Record<Theme, PNG | null> = { light: null, dark: null };
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  try {
    const page: Page = await context.newPage();
    const response = await page.goto(url, { waitUntil: "load", timeout: 90000 });
    if (!response?.ok()) return shots;
    const found = await page.waitForSelector("[data-visual]", { timeout: 90000 }).then(() => true, () => false);
    if (!found) return shots;
    await page.addStyleTag({ content: "astro-dev-toolbar, vite-error-overlay { display: none !important; }" });
    await page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(300);
    for (const theme of themes) {
      await page.emulateMedia({ colorScheme: theme });
      await page.evaluate((dark: boolean) => {
        document.documentElement.classList.toggle("dark", dark);
        document.documentElement.classList.toggle("light", !dark);
      }, theme === "dark");
      await page.waitForTimeout(150);
      shots[theme] = await page.locator("[data-visual]").first().screenshot({ animations: "disabled" }).then((buffer) => PNG.sync.read(buffer), () => null);
    }
    return shots;
  } finally {
    await context.close();
  }
}

function pad(image: PNG, width: number, height: number): PNG {
  const canvas = new PNG({ width, height });
  canvas.data.fill(0);
  PNG.bitblt(image, canvas, 0, 0, image.width, image.height, 0, 0);
  return canvas;
}

const CONCURRENCY = Number(process.env.VISUAL_CONCURRENCY ?? 4);
const browser = await launch();
const summaries = new Map<string, string>();
let drifted = false;

async function check(name: string): Promise<void> {
  const dir = join(OUT, kebab(name));
  mkdirSync(dir, { recursive: true });
  const cells: string[] = [];
  const lines: string[] = [];
  let pieceDrift = false;
  for (const width of widths) {
    const [svelteShots, astroShots] = await Promise.all([
      capture(browser, visualUrl(SVELTE, name), width).catch(() => ({ light: null, dark: null })),
      capture(browser, visualUrl(ASTRO, name), width).catch(() => ({ light: null, dark: null })),
    ]);
    for (const theme of themes) {
      const label = `${name} ${theme} ${width}`;
      const svelte = svelteShots[theme];
      const astro = astroShots[theme];
      const missing = [!svelte && "svelte", !astro && "astro"].filter(Boolean);
      if (missing.length) {
        pieceDrift = true;
        cells.push(`${theme}-${width} missing ${missing.join(",")}`);
        lines.push(`drift ${label} missing ${missing.join(",")}`);
        continue;
      }
      const W = Math.max(svelte!.width, astro!.width);
      const H = Math.max(svelte!.height, astro!.height);
      const a = pad(svelte!, W, H);
      const b = pad(astro!, W, H);
      const diff = new PNG({ width: W, height: H });
      const count = pixelmatch(a.data, b.data, diff.data, W, H, { threshold: THRESHOLD });
      const ratio = count / (W * H);
      const stem = join(dir, `${theme}-${width}`);
      writeFileSync(`${stem}-svelte.png`, PNG.sync.write(a));
      writeFileSync(`${stem}-astro.png`, PNG.sync.write(b));
      writeFileSync(`${stem}-diff.png`, PNG.sync.write(diff));
      const status = ratio > MAX_RATIO ? "drift" : "ok";
      if (status === "drift") pieceDrift = true;
      cells.push(`${theme}-${width} ratio=${ratio.toFixed(4)}`);
      lines.push(`${status} ${label} ratio=${ratio.toFixed(4)} size svelte ${svelte!.width}x${svelte!.height} astro ${astro!.width}x${astro!.height}`);
    }
  }
  if (pieceDrift) drifted = true;
  console.log(lines.join("\n"));
  summaries.set(name, `${name}: ${pieceDrift ? "drift" : "ok"} | ${cells.join(" | ")}`);
}

try {
  const queue = [...subjects];
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) await check(name);
  }));
} finally {
  await browser.close();
}

console.log("");
for (const name of subjects) console.log(summaries.get(name));
process.exit(drifted ? 1 : 0);
