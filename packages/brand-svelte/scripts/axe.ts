import { chromium, type Browser } from "playwright";

type AxeResults = { violations: { id: string; nodes: { target: string[] }[] }[] };
type AxeWindow = { axe?: { run: () => Promise<AxeResults> } };

const base = process.env.SB ?? "http://localhost:6007";
const res = await fetch(`${base}/index.json`);
if (!res.ok) throw new Error(`Failed to fetch ${base}/index.json (${res.status})`);
const index: { entries: Record<string, { type: string; id: string }> } = await res.json();
const stories = Object.values(index.entries)
  .filter((e) => e.type === "story")
  .map((e) => e.id);

async function auditStory(browser: Browser, id: string): Promise<string[]> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await context.newPage();
    await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`, { waitUntil: "load" });
    await page
      .locator("#storybook-root")
      .first()
      .waitFor({ timeout: 30000 })
      .catch(() => {});
    await page.waitForFunction(() => Boolean(window.axe), null, { timeout: 30000 }).catch(() => {});
    const found = await page.evaluate(async () => {
      const axe = (window as unknown as AxeWindow).axe;
      if (!axe) return ["axe not loaded"];
      for (let i = 0; i < 40; i++) {
        try {
          const results = await axe.run();
          return results.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`));
        } catch (error) {
          if (!String(error).includes("already running")) throw error;
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
      }
      return ["axe never finished"];
    });
    return found.map((v) => `${id}  ${v}`);
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch();
const violations: string[] = [];
try {
  for (const id of stories) violations.push(...(await auditStory(browser, id)));
} finally {
  await browser.close();
}
console.log(`${stories.length} stories checked, ${violations.length} violations`);
for (const v of violations) console.log("  " + v);
if (violations.length > 0) process.exitCode = 1;
