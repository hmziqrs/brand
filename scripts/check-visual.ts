import { chromium, type Browser, type Page } from "playwright";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

type Fixture = { props?: Record<string, unknown>; skip?: string; visual?: false; expect?: string[] };
type Theme = "dark" | "light";
type Box = { x: number; y: number; width: number; height: number };
type Shot = { raw: Buffer; boxes: Record<string, Box> };

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(root, "compare/visual");
const fixtures: Record<string, Fixture> = JSON.parse(
  readFileSync(join(root, "packages/brand-roster/markup-fixtures.json"), "utf8"),
).fixtures;

const SVELTE = process.env.SVELTE_URL ?? "http://localhost:5173";
const ASTRO = process.env.ASTRO_URL ?? "http://localhost:4322";
const themes: Theme[] = ["light", "dark"];
const widths = [360, 768, 1024, 1280];
const THRESHOLD = 0.2;
const parsedRatio = Number(process.env.VISUAL_MAX_RATIO ?? 0.02);
if (!Number.isFinite(parsedRatio) || parsedRatio < 0)
  throw new Error(`Invalid VISUAL_MAX_RATIO: ${process.env.VISUAL_MAX_RATIO}`);
const MAX_RATIO = parsedRatio;

const kebab = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const baseOf = (key: string): string => key.replace(/#.*$/, "");

const names = [
  ...new Set(
    process.argv.slice(2).flatMap((arg) => {
      const wanted = arg.toLowerCase();
      const hits = Object.entries(fixtures).filter(
        ([key]) => key.toLowerCase() === wanted || baseOf(key).toLowerCase() === wanted,
      );
      if (hits.length === 0) {
        console.error(`No fixture "${arg}" in packages/brand-roster/markup-fixtures.json.`);
        process.exit(1);
      }
      const live = hits.filter(([, fixture]) => !fixture.skip).map(([key]) => key);
      if (live.length === 0) {
        const reasons = hits.map(([key, fixture]) => `${key}: ${fixture.skip}`).join("; ");
        console.error(`${arg} is skipped in packages/brand-roster/markup-fixtures.json: ${reasons}`);
        process.exit(1);
      }
      return live;
    }),
  ),
];
const subjects = names.length
  ? names
  : Object.entries(fixtures)
      .filter(([, fixture]) => !fixture.skip && fixture.visual !== false)
      .map(([name]) => name);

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
    console.error(
      `check:visual: ${server.name} kit not reachable at ${server.url}. Start it, or point ${server.env} at a running server.`,
    );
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

const fontsReady = (page: Page): Promise<void> => page.evaluate(() => document.fonts.ready.then(() => undefined));
const settleFrame = (page: Page): Promise<void> =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        requestAnimationFrame(() => requestAnimationFrame(() => done()));
      }),
  );

async function captureOnPage(page: Page, url: string, width: number): Promise<Record<Theme, Shot | null>> {
  const shots: Record<Theme, Shot | null> = { light: null, dark: null };
  await page.setViewportSize({ width, height: 900 });
  const response = await page.goto(url, { waitUntil: "load", timeout: 90000 });
  if (!response?.ok()) return shots;
  const found = await page.waitForSelector("[data-visual]", { timeout: 90000 }).then(
    () => true,
    () => false,
  );
  if (!found) return shots;
  await page.addStyleTag({ content: "astro-dev-toolbar, vite-error-overlay { display: none !important; }" });
  await page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => undefined);
  await fontsReady(page);
  await settleFrame(page);
  for (const theme of themes) {
    await page.emulateMedia({ colorScheme: theme });
    await page.evaluate((mode: Theme) => {
      const runtime = (window as Window & { __brandTheme?: unknown }).__brandTheme;
      if (runtime) {
        document.dispatchEvent(new CustomEvent("brand:theme-set", { detail: { mode } }));
        return;
      }
      const html = document.documentElement;
      html.classList.toggle("dark", mode === "dark");
      html.classList.remove("light");
      html.style.colorScheme = mode;
    }, theme);
    await fontsReady(page);
    await settleFrame(page);
    const boxes = await page.evaluate(() => {
      const host = document.querySelector("[data-visual]");
      const out: Record<string, { x: number; y: number; width: number; height: number }> = {};
      if (!host) return out;
      const origin = host.getBoundingClientRect();
      const walk = (el: Element, path: string): void => {
        const r = el.getBoundingClientRect();
        out[path] = { x: r.x - origin.x, y: r.y - origin.y, width: r.width, height: r.height };
        Array.from(el.children).forEach((child, i) => walk(child, `${path}/${child.tagName.toLowerCase()}[${i}]`));
      };
      walk(host, "root");
      return out;
    });
    const raw = await page
      .locator("[data-visual]")
      .first()
      .screenshot({ animations: "disabled" })
      .catch(() => null);
    shots[theme] = raw ? { raw, boxes } : null;
  }
  return shots;
}

const SHIFT_PX = 1;

function shifts(light: Record<string, Box>, dark: Record<string, Box>): string[] {
  const out: string[] = [];
  for (const [path, a] of Object.entries(light)) {
    const b = dark[path];
    if (!b) {
      out.push(`${path} missing in dark`);
      continue;
    }
    const delta = Math.max(
      Math.abs(a.x - b.x),
      Math.abs(a.y - b.y),
      Math.abs(a.width - b.width),
      Math.abs(a.height - b.height),
    );
    if (delta > SHIFT_PX)
      out.push(
        `${path} light ${a.width.toFixed(1)}x${a.height.toFixed(1)}@${a.x.toFixed(1)},${a.y.toFixed(1)} dark ${b.width.toFixed(1)}x${b.height.toFixed(1)}@${b.x.toFixed(1)},${b.y.toFixed(1)}`,
      );
  }
  for (const path of Object.keys(dark)) if (!light[path]) out.push(`${path} missing in light`);
  return out;
}

function reportShifts(
  name: string,
  width: number,
  kits: [string, Record<Theme, Shot | null>][],
  cells: string[],
  lines: string[],
): boolean {
  let drift = false;
  for (const [kit, kitShots] of kits) {
    if (!kitShots.light || !kitShots.dark) continue;
    const found = shifts(kitShots.light.boxes, kitShots.dark.boxes);
    if (!found.length) continue;
    drift = true;
    cells.push(`${kit}-${width} theme-shift ${found.length}`);
    for (const entry of found.slice(0, 5)) lines.push(`shift ${name} ${kit} ${width} ${entry}`);
  }
  return drift;
}

function pad(image: PNG, width: number, height: number): PNG {
  const canvas = new PNG({ width, height });
  canvas.data.fill(0);
  PNG.bitblt(image, canvas, 0, 0, image.width, image.height, 0, 0);
  return canvas;
}

const parsedConcurrency = Number(process.env.VISUAL_CONCURRENCY ?? 4);
if (!Number.isInteger(parsedConcurrency) || parsedConcurrency < 1)
  throw new Error(`Invalid VISUAL_CONCURRENCY: ${process.env.VISUAL_CONCURRENCY}`);
const CONCURRENCY = parsedConcurrency;
const browser = await launch();
const summaries = new Map<string, string>();
let drifted = false;

function compareTheme(
  at: { name: string; dir: string; theme: Theme; width: number },
  svelteRaw: Buffer | null,
  astroRaw: Buffer | null,
  cells: string[],
  lines: string[],
): boolean {
  const { name, dir, theme, width } = at;
  const label = `${name} ${theme} ${width}`;
  const missing = [!svelteRaw && "svelte", !astroRaw && "astro"].filter(Boolean);
  if (!svelteRaw || !astroRaw) {
    cells.push(`${theme}-${width} missing ${missing.join(",")}`);
    lines.push(`drift ${label} missing ${missing.join(",")}`);
    return true;
  }
  const stem = join(dir, `${theme}-${width}`);
  if (Buffer.compare(svelteRaw, astroRaw) === 0) {
    writeFileSync(`${stem}-svelte.png`, svelteRaw);
    writeFileSync(`${stem}-astro.png`, astroRaw);
    cells.push(`${theme}-${width} ratio=0.0000`);
    lines.push(`ok ${label} ratio=0.0000 identical`);
    return false;
  }
  const svelte = PNG.sync.read(svelteRaw);
  const astro = PNG.sync.read(astroRaw);
  const W = Math.max(svelte.width, astro.width);
  const H = Math.max(svelte.height, astro.height);
  const a = pad(svelte, W, H);
  const b = pad(astro, W, H);
  const diff = new PNG({ width: W, height: H });
  const count = pixelmatch(a.data, b.data, diff.data, W, H, { threshold: THRESHOLD });
  const ratio = count / (W * H);
  writeFileSync(`${stem}-svelte.png`, PNG.sync.write(a));
  writeFileSync(`${stem}-astro.png`, PNG.sync.write(b));
  writeFileSync(`${stem}-diff.png`, PNG.sync.write(diff));
  const sizeDrift = Math.abs(svelte.width - astro.width) > 1 || Math.abs(svelte.height - astro.height) > 1;
  const status = sizeDrift || ratio > MAX_RATIO ? "drift" : "ok";
  cells.push(`${theme}-${width} ratio=${ratio.toFixed(4)}${sizeDrift ? " size-mismatch" : ""}`);
  lines.push(
    `${status} ${label} ratio=${ratio.toFixed(4)} size svelte ${svelte.width}x${svelte.height} astro ${astro.width}x${astro.height}`,
  );
  return status === "drift";
}

async function check(name: string, sveltePage: Page, astroPage: Page): Promise<void> {
  const dir = join(OUT, kebab(name).replace("#", "-"));
  mkdirSync(dir, { recursive: true });
  const cells: string[] = [];
  const lines: string[] = [];
  let pieceDrift = false;
  for (const width of widths) {
    const [svelteShots, astroShots] = await Promise.all([
      captureOnPage(sveltePage, visualUrl(SVELTE, name), width).catch(() => ({ light: null, dark: null })),
      captureOnPage(astroPage, visualUrl(ASTRO, name), width).catch(() => ({ light: null, dark: null })),
    ]);
    if (
      reportShifts(
        name,
        width,
        [
          ["svelte", svelteShots],
          ["astro", astroShots],
        ],
        cells,
        lines,
      )
    )
      pieceDrift = true;
    for (const theme of themes) {
      if (
        compareTheme(
          { name, dir, theme, width },
          svelteShots[theme]?.raw ?? null,
          astroShots[theme]?.raw ?? null,
          cells,
          lines,
        )
      )
        pieceDrift = true;
    }
  }
  if (pieceDrift) drifted = true;
  console.log(lines.join("\n"));
  summaries.set(name, `${name}: ${pieceDrift ? "drift" : "ok"} | ${cells.join(" | ")}`);
}

try {
  const queue = [...subjects];
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
      const svelteCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
      const astroCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
      try {
        const [sveltePage, astroPage] = await Promise.all([svelteCtx.newPage(), astroCtx.newPage()]);
        for (let name = queue.shift(); name; name = queue.shift()) await check(name, sveltePage, astroPage);
      } finally {
        await Promise.all([svelteCtx.close(), astroCtx.close()]);
      }
    }),
  );
} finally {
  await browser.close();
}

console.log("");
for (const name of subjects) console.log(summaries.get(name));
process.exit(drifted ? 1 : 0);
