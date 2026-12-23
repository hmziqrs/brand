import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { RETRY_DELAYS, retried } from "./retry.ts";

export type Theme = "dark" | "light";
export type View = { width: number; height: number; theme: Theme };
export type PageError = { text: string; url?: string };

export interface Tab {
  open(url: string): Promise<void>;
  evaluate(script: string): Promise<unknown>;
  screenshot(path: string, full?: boolean): Promise<void>;
  errors(): Promise<PageError[]>;
  close(): Promise<void>;
}

export interface Browser {
  name: "playwright" | "agent-browser";
  tabs: number;
  tab(view: View): Promise<Tab>;
  close(): Promise<void>;
}

export type BrowserChoice = Browser["name"];

export const installMessage =
  'hmziq-brand review needs a browser. Run "bun add -D playwright && bunx playwright install chromium", then run it again.';

export const analyticsHosts =
  /googletagmanager|google-analytics|analytics\.google|firebase|doubleclick|cloudflareinsights/i;

const PLAYWRIGHT_TABS = 4;
const NAVIGATION_TIMEOUT_MS = 45_000;

type PlaywrightRoute = { fulfill(answer: { status: number; body: string }): Promise<void> };
type PlaywrightMessage = { type(): string; text(): string; location(): { url: string } };
type PlaywrightPage = {
  goto(url: string, options: { waitUntil: "load"; timeout: number }): Promise<unknown>;
  evaluate(script: string): Promise<unknown>;
  screenshot(options: { path: string; fullPage: boolean }): Promise<unknown>;
  on(event: "console", listener: (message: PlaywrightMessage) => void): unknown;
  on(event: "pageerror", listener: (error: Error) => void): unknown;
};
type PlaywrightContext = {
  newPage(): Promise<PlaywrightPage>;
  route(url: RegExp, handler: (route: PlaywrightRoute) => Promise<void>): Promise<unknown>;
  close(): Promise<void>;
};
type PlaywrightBrowser = {
  newContext(options: {
    viewport: { width: number; height: number };
    colorScheme: Theme;
    reducedMotion: "reduce";
  }): Promise<PlaywrightContext>;
  close(): Promise<void>;
};
type Playwright = { chromium: { launch(options?: { channel: string }): Promise<PlaywrightBrowser> } };

const isPlaywright = (value: unknown): value is Playwright =>
  typeof value === "object" && value !== null && "chromium" in value;

async function importFrom(base: string, name: string): Promise<Playwright | undefined> {
  try {
    const module: unknown = await import(pathToFileURL(createRequire(base).resolve(name)).href);
    return [module, (module as { default?: unknown }).default].find(isPlaywright);
  } catch {
    return undefined;
  }
}

async function importPlaywright(cwd: string): Promise<Playwright | undefined> {
  const names = ["playwright", "playwright-core", "@playwright/test"];
  const bases = [join(cwd, "package.json"), import.meta.url];
  for (const [base, name] of bases.flatMap((from) => names.map((wanted) => [from, wanted] as const))) {
    const found = await importFrom(base, name);
    if (found !== undefined) return found;
  }
  return undefined;
}

async function openPlaywright(cwd: string): Promise<Browser | undefined> {
  const playwright = await importPlaywright(cwd);
  if (playwright === undefined) return undefined;
  const { chromium } = playwright;
  const browser = await chromium
    .launch()
    .catch(() => chromium.launch({ channel: "chrome" }))
    .catch(() => undefined);
  if (browser === undefined) return undefined;
  return {
    name: "playwright",
    tabs: PLAYWRIGHT_TABS,
    tab: (view) => playwrightTab(browser, view),
    close: () => browser.close(),
  };
}

async function playwrightTab(browser: PlaywrightBrowser, view: View): Promise<Tab> {
  const context = await browser.newContext({
    viewport: { width: view.width, height: view.height },
    colorScheme: view.theme,
    reducedMotion: "reduce",
  });
  await context.route(analyticsHosts, (route) => route.fulfill({ status: 204, body: "" }));
  const page = await context.newPage();
  const errors: PageError[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push({ text: message.text(), url: message.location().url });
  });
  page.on("pageerror", (error) => errors.push({ text: error.message }));
  return {
    open: async (url) => {
      await page.goto(url, { waitUntil: "load", timeout: NAVIGATION_TIMEOUT_MS });
    },
    evaluate: (script) => page.evaluate(script),
    screenshot: async (path, full = false) => {
      await page.screenshot({ path, fullPage: full });
    },
    errors: () => Promise.resolve(errors),
    close: () => context.close(),
  };
}

type AgentAnswer = { success?: boolean; data?: Record<string, unknown> | null; error?: string | null };

function runAgent(session: string, args: readonly string[]): Promise<Record<string, unknown>> {
  return new Promise((done, fail) => {
    const child = spawn("agent-browser", ["--session", session, "--json", ...args], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (chunk: Buffer) => (output += chunk.toString()));
    child.on("error", fail);
    child.on("close", () => {
      try {
        const answer = JSON.parse(output) as AgentAnswer;
        if (answer.success === true) done(answer.data ?? {});
        else fail(new Error(`agent-browser ${args[0] ?? ""}: ${answer.error ?? "failed"}`));
      } catch {
        fail(new Error(`agent-browser ${args[0] ?? ""}: ${output.trim() || "no answer"}`));
      }
    });
  });
}

const listOf = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value)
    ? value.filter((item: unknown): item is Record<string, unknown> => typeof item === "object" && item !== null)
    : [];
const textOf = (item: Record<string, unknown>): string =>
  [item.text, item.message].find((value): value is string => typeof value === "string") ?? JSON.stringify(item);

export const isBusy = (error: unknown): boolean =>
  error instanceof Error && /temporarily unavailable|EAGAIN/i.test(error.message);

async function agentTab(session: string, view: View): Promise<Tab> {
  const run = (...args: string[]) => retried(() => runAgent(session, args), RETRY_DELAYS, isBusy);
  await run("open", "about:blank");
  await run("set", "viewport", String(view.width), String(view.height));
  await run("set", "media", view.theme, "reduced-motion");
  await run("console", "--clear");
  await run("errors", "--clear");
  return {
    open: async (url) => {
      await run("open", url);
    },
    evaluate: async (script) => (await run("eval", script)).result,
    screenshot: async (path, full = false) => {
      await run("screenshot", path, ...(full ? ["--full"] : []));
    },
    errors: async () => {
      const logged = listOf((await run("console")).messages).filter((item) => item.type === "error");
      const thrown = listOf((await run("errors")).errors);
      return [...logged, ...thrown].map((item) => ({ text: textOf(item) }));
    },
    close: () => Promise.resolve(),
  };
}

function openAgentBrowser(): Browser | undefined {
  if (spawnSync("agent-browser", ["--version"], { stdio: "ignore" }).status !== 0) return undefined;
  // why: macOS caps a unix socket path at 104 bytes and agent-browser puts the session name in it
  const session = `hbr${process.pid}`;
  return {
    name: "agent-browser",
    tabs: 1,
    tab: (view) => agentTab(session, view),
    close: async () => {
      await runAgent(session, ["close"]).catch(() => undefined);
    },
  };
}

export async function openBrowser(cwd: string, choice?: BrowserChoice): Promise<Browser | undefined> {
  const playwright = choice === "agent-browser" ? undefined : await openPlaywright(cwd);
  if (playwright !== undefined || choice === "playwright") return playwright;
  return openAgentBrowser();
}
