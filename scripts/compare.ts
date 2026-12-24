import { chromium } from "playwright";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

type Piece = { name: string; group: string; page?: string; docs?: string | null; astro?: string | null };
type View = { label: string; url: string; kit?: "svelte" | "astro" };
type Shot = { subject: string; theme: string; width: number; label: string; file: string };

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(root, "compare");
const roster: Piece[] = JSON.parse(readFileSync(join(root, "packages/brand-roster/pieces.json"), "utf8")).pieces;

const DOCS = process.env.DOCS_URL ?? "http://localhost:4323";
const ASTRO = process.env.ASTRO_URL ?? "http://localhost:4321";
const SVELTE_APP = process.env.SVELTE_APP_URL ?? "http://localhost:5173";
const ASTRO_APP = process.env.ASTRO_APP_URL ?? "http://localhost:4322";

const [argument, ...pagePaths] = process.argv.slice(2);
const reportOnly = argument === "--report";
const themes = ["dark", "light"] as const;
const widths = [360, 1280];
const viewLabels = ["docs", "svelte", "astro", "svelte-app", "astro-app"];

const galleryPage = new Map<string, string>();
for (const name of readdirSync(join(root, "boilerplates/astro-app/src/pages/kit"))) {
  if (!name.endsWith(".astro")) continue;
  for (const match of readFileSync(join(root, "boilerplates/astro-app/src/pages/kit", name), "utf8").matchAll(
    /\bid=\{?['"]piece-([\w-]+)['"]/g,
  ))
    if (match[1] !== undefined) galleryPage.set(match[1], name.replace(/\.astro$/, ""));
}

type Capture = { theme: "dark" | "light"; width: number; shots: Shot[] };
type Subject = Piece;
type Target = View;
type Browser = Awaited<ReturnType<typeof chromium.launch>>;

async function captureTarget(browser: Browser, subject: Subject, target: Target, { theme, width, shots }: Capture) {
  const file = `${subject.name.toLowerCase().replace(/[^\w]+/g, "-")}-${target.label}-${theme}-${width}.png`;
  const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
  const page = await context.newPage();
  page.on("pageerror", (error: Error) =>
    console.error(`  ! ${subject.name} (${target.label}) threw: ${error.message}`),
  );
  try {
    await page.goto(target.url, { waitUntil: "networkidle", timeout: 15000 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`  ! ${subject.name}: ${target.label} not reachable at ${target.url} (${message.split("\n")[0]})`);
    await context.close();
    return;
  }
  if (target.kit) {
    const anchor = target.url.split("#")[1];
    const scope = anchor ? page.locator(`[id="${anchor}"]`).first() : page;
    const control = scope.locator(`[data-role=kit] button[data-value=${target.kit}]`).first();
    await control.scrollIntoViewIfNeeded();
    await control.click();
    await page.waitForTimeout(1200);
  }
  await page.evaluate((dark: boolean) => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.classList.toggle("light", !dark);
  }, theme === "dark");
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT, file), fullPage: true });
  await context.close();
  shots.push({ subject: subject.name, theme, width, label: target.label, file });
}

function views(subject: Piece): View[] {
  if (subject.page) {
    return [
      { label: "svelte-app", url: `${SVELTE_APP}${subject.page}` },
      { label: "astro-app", url: `${ASTRO_APP}${subject.page}` },
    ];
  }
  return [
    subject.docs && { label: "docs", url: `${DOCS}${subject.docs}` },
    subject.docs && { label: "svelte", url: `${DOCS}${subject.docs}`, kit: "svelte" },
    subject.astro &&
      subject.astro !== "not yet" && {
        label: "astro",
        url: `${ASTRO}/kit/${galleryPage.get(subject.astro) ?? subject.group}#piece-${subject.astro}`,
      },
  ].filter((view): view is View => Boolean(view));
}

let subjects: Piece[];
if (reportOnly) {
  subjects = [];
} else if (argument === "--pages") {
  const paths = pagePaths
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);
  if (!paths.length) {
    console.error(
      "usage: compare --pages <path> [more paths]   (the same routes in both boilerplates, e.g. / /app/overview)",
    );
    process.exit(1);
  }
  subjects = paths.map((path) => ({ name: `page ${path}`, group: "pages", page: path }));
} else if (!argument || argument === "all") {
  subjects = roster;
} else {
  subjects = roster.filter(
    (p) => p.name.toLowerCase() === argument.toLowerCase() || p.group === argument.toLowerCase(),
  );
  if (!subjects.length) {
    console.error(
      `No piece or group "${argument}" in packages/brand-roster/pieces.json. Groups: ${[...new Set(roster.map((p) => p.group))].join(", ")}.`,
    );
    process.exit(1);
  }
}

mkdirSync(OUT, { recursive: true });
const shots: Shot[] = [];

async function captureSubject(browser: Browser, subject: Subject, targets: ReturnType<typeof views>) {
  for (const theme of themes) {
    for (const width of widths) {
      await Promise.all(targets.map((target) => captureTarget(browser, subject, target, { theme, width, shots })));
    }
  }
}

const browser = reportOnly ? null : await chromium.launch();
try {
  for (const subject of subjects) {
    if (!browser) break;
    const targets = views(subject);
    if (!subject.page && !subject.docs) console.log(`- ${subject.name}: no docs anchor, Svelte view not shot`);
    if (!targets.length) {
      console.log(`- ${subject.name}: nothing to shoot yet`);
      continue;
    }
    await captureSubject(browser, subject, targets);
    console.log(`- ${subject.name}: ${targets.map((t) => t.label).join(", ")}`);
  }
} finally {
  await browser?.close();
}

const slug = (name: string): string => name.toLowerCase().replace(/[^\w]+/g, "-");
const display = new Map<string, string>();
for (const piece of roster) display.set(slug(piece.name), piece.name);
for (const subject of subjects) display.set(slug(subject.name), subject.name);

const onDisk = new Map<string, Map<string, string>>();
for (const file of readdirSync(OUT).sort()) {
  const match = /^(.*)-(docs|svelte|astro|svelte-app|astro-app)-(dark|light)-(\d+)\.png$/.exec(file);
  if (!match) continue;
  const [, subject, label, theme, width] = match;
  if (subject === undefined) continue;
  let subjectMap = onDisk.get(subject);
  if (!subjectMap) {
    subjectMap = new Map();
    onDisk.set(subject, subjectMap);
  }
  subjectMap.set(`${label}|${theme}|${width}`, file);
}

const rosterOrder = new Map<string, number>(roster.map((piece, index) => [slug(piece.name), index]));
const subjectsInOrder = [...onDisk.keys()].sort((a, b) => {
  const ai = rosterOrder.get(a) ?? Infinity;
  const bi = rosterOrder.get(b) ?? Infinity;
  return ai === bi ? a.localeCompare(b) : ai - bi;
});

const cellHtml = (subject: string, theme: string): string[] =>
  viewLabels.flatMap((label) =>
    widths.map((width) => {
      const file = onDisk.get(subject)?.get(`${label}|${theme}|${width}`);
      return file ? `<td><img src="${file}" loading="lazy"></td>` : "<td></td>";
    }),
  );

const rows: string[] = [];
for (const subject of subjectsInOrder) {
  for (const theme of themes) {
    const cells = cellHtml(subject, theme);
    if (cells.some((cell) => cell !== "<td></td>")) {
      rows.push(`<tr><th>${display.get(subject) ?? subject}<br>${theme}</th>${cells.join("")}</tr>`);
    }
  }
}
writeFileSync(
  join(OUT, "index.html"),
  `<!doctype html><meta charset="utf-8"><title>compare</title>
<style>body{background:#171717;color:#fafafa;font:14px/1.5 system-ui;margin:2rem}table{border-collapse:collapse}th{white-space:nowrap;text-align:left;padding:8px;border:1px solid #262626}td{padding:8px;vertical-align:top;border:1px solid #262626}img{display:block;max-height:340px;width:auto}</style>
<h1>compare</h1><table>${rows.join("\n")}</table>`,
);
const relaid = [...onDisk.values()].reduce((count, subjectViews) => count + subjectViews.size, 0);
console.log(
  `\n${reportOnly ? `${relaid} shots relayed` : `${shots.length} screenshots taken`} — ${subjectsInOrder.length} subjects in ${relative(root, OUT)}/index.html`,
);
