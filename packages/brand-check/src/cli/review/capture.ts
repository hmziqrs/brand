import { join } from "node:path";
import { analyticsHosts, type Browser, type PageError, type Tab, type Theme, type View } from "./browser.ts";
import { checksLayout, layoutProblems, measureLayout, type Layout } from "./layout.ts";
import type { Target } from "./pages.ts";
import { attempt, type Failure } from "./retry.ts";

export type Shots = { site: string; target: Target; view: View; tiles: string[]; scrolled?: string; footer?: string };
export type Capture = { shots: Shots; problems: string[]; unseenTiles: number };
export type CaptureJob = { site: string; target: Target; view: View; dir: string; maxTiles: number };

export const views: readonly View[] = [1440, 390].flatMap((width) =>
  (["dark", "light"] as const).map((theme) => ({ width, height: width === 390 ? 844 : 900, theme })),
);

const STICKY_HEADER_ALLOWANCE = 80;

const settle = `(async () => {
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  await Promise.race([document.fonts.ready, pause(3000)]);
  const images = [...document.images].filter((image) => !image.complete);
  await Promise.race([Promise.all(images.map((image) => image.decode().catch(() => undefined))), pause(3000)]);
  await frame();
  return true;
})()`;

const setTheme = (theme: Theme): string => `(() => {
  for (const image of document.images) image.loading = "eager";
  document.dispatchEvent(new CustomEvent("brand:theme-set", { detail: { mode: "${theme}" } }));
  return true;
})()`;

const measure = `(() => {
  const root = document.documentElement;
  const by = root.scrollWidth - root.clientWidth;
  const wide = by <= 0 ? [] : [...document.body.querySelectorAll("*")].filter((node) => {
    const box = node.getBoundingClientRect();
    return box.width > 0 && box.right > root.clientWidth + 1;
  });
  const last = wide.find((node) => !wide.some((other) => other !== node && node.contains(other))) ?? null;
  const slot = last?.closest("[data-slot]")?.getAttribute("data-slot");
  return JSON.stringify({
    height: root.scrollHeight,
    overflow: Math.max(0, by),
    culprit: last ? "<" + last.tagName.toLowerCase() + ">" + (slot ? " in " + slot : "") : "",
  });
})()`;

const scrollTo = (top: number): string =>
  `(async () => { window.scrollTo({ top: ${top}, behavior: "instant" }); await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))); return window.scrollY; })()`;

type Measured = { height: number; overflow: number; culprit: string };

export function tileOffsets(pageHeight: number, viewHeight: number): number[] {
  const last = Math.max(0, pageHeight - viewHeight);
  const step = viewHeight - STICKY_HEADER_ALLOWANCE;
  const count = Math.ceil(last / step);
  return [0, ...Array.from({ length: count }, (_, index) => Math.min(last, (index + 1) * step))];
}

export function realErrors(errors: readonly PageError[], target: Target): string[] {
  const kept = errors.filter(({ text, url }) => {
    if (analyticsHosts.test(text) || analyticsHosts.test(url ?? "")) return false;
    const ownStatus = target.notFound && /Failed to load resource.*404/.test(text);
    return !(ownStatus && (url === undefined || url === target.url));
  });
  return [...new Set(kept.map(({ text, url }) => (url ? `${text} (${url})` : text)))];
}

const pad = (index: number): string => String(index + 1).padStart(2, "0");

async function shoot(tab: Tab, job: CaptureJob, stem: string): Promise<Capture> {
  const { target, view } = job;
  await tab.open(target.url);
  await tab.evaluate(setTheme(view.theme));
  await tab.evaluate(settle);
  const measured = JSON.parse(String(await tab.evaluate(measure))) as Measured;
  const layout = checksLayout(view)
    ? layoutProblems(JSON.parse(String(await tab.evaluate(measureLayout))) as Layout)
    : [];
  const offsets = tileOffsets(measured.height, view.height);
  const footerAt = offsets.at(-1) ?? 0;
  const taken = offsets.slice(0, job.maxTiles);
  const tiles: string[] = [];
  for (const [index, top] of taken.entries()) {
    const path = `${stem}-${pad(index)}.png`;
    await tab.evaluate(scrollTo(top));
    await tab.screenshot(path);
    tiles.push(path);
  }
  const footer = `${stem}-footer.png`;
  await tab.evaluate(scrollTo(footerAt));
  await tab.screenshot(footer);
  const where = `${target.path} at ${view.width} ${view.theme}`;
  const problems = [
    ...(measured.overflow > 0
      ? [`${where}: page scrolls sideways by ${measured.overflow}px; first wide element ${measured.culprit}`]
      : []),
    ...layout.map((problem) => `${where}: ${problem}`),
    ...realErrors(await tab.errors(), target).map((error) => `${where}: console error: ${error}`),
  ];
  const scrolled = tiles[1];
  return {
    shots: { site: job.site, target, view, tiles, footer, ...(scrolled === undefined ? {} : { scrolled }) },
    problems,
    unseenTiles: offsets.length - taken.length,
  };
}

export async function capture(browser: Browser, job: CaptureJob): Promise<Capture> {
  const { target, view } = job;
  const tab = await browser.tab(view);
  try {
    return await shoot(tab, job, join(job.dir, `${target.name}-${view.width}-${view.theme}`));
  } finally {
    await tab.close();
  }
}

export async function captureAll(
  browser: Browser,
  jobs: readonly CaptureJob[],
  delays?: readonly number[],
): Promise<{ captures: Capture[]; failures: Failure[] }> {
  const attempts = await pooled(jobs, browser.tabs, (job) => {
    const { site, target, view } = job;
    return attempt(`${site} ${target.path} at ${view.width} ${view.theme}`, () => capture(browser, job), delays);
  });
  return {
    captures: attempts.flatMap(({ done }) => done ?? []),
    failures: attempts.flatMap(({ failed }) => failed ?? []),
  };
}

export async function pooled<Job, Result>(
  jobs: readonly Job[],
  size: number,
  run: (job: Job) => Promise<Result>,
): Promise<Result[]> {
  const results: Result[] = [];
  const queue = [...jobs.entries()];
  const worker = async (): Promise<void> => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) results[next[0]] = await run(next[1]);
  };
  await Promise.all(Array.from({ length: size }, worker));
  return results;
}
