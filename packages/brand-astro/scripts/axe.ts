import { chromium, type Browser } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const base = process.env.ASTRO_URL ?? "http://localhost:4321";

const html = await (await fetch(`${base}/kit/`)).text();
const pages = ["/kit/", ...new Set([...html.matchAll(/href="(\/kit\/[^"#?]*)"/g)].map((m) => m[1]))].sort();

async function auditPage(browser: Browser, path: string): Promise<string[]> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${base}${path}`, { waitUntil: "load" });
    await page.waitForTimeout(500);
    const results = await new AxeBuilder({ page }).analyze();
    return [
      ...results.violations.map((v) => `${path}  ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
      ...errors.map((error) => `${path}  pageerror: ${error}`),
    ];
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch();
const violations: string[] = [];
try {
  for (const path of pages) violations.push(...(await auditPage(browser, path)));
} finally {
  await browser.close();
}
console.log(`${pages.length} gallery pages checked, ${violations.length} violations`);
for (const v of violations) console.log("  " + v);
if (violations.length > 0) process.exitCode = 1;
