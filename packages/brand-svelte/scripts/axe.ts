import { chromium } from "playwright";

type AxeResults = { violations: { id: string; nodes: { target: string[] }[] }[] };
type AxeWindow = { axe?: { run: () => Promise<AxeResults> } };

const base = process.env.SB ?? "http://localhost:6007";
const index: { entries: Record<string, { type: string; id: string }> } = await (await fetch(`${base}/index.json`)).json();
const stories = Object.values(index.entries).filter((e) => e.type === "story").map((e) => e.id);
const browser = await chromium.launch();
const violations: string[] = [];
for (const id of stories) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`, { waitUntil: "load" });
  await page.locator("#storybook-root").first().waitFor({ timeout: 30000 }).catch(() => {});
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
  for (const v of found) violations.push(`${id}  ${v}`);
  await page.close();
}
await browser.close();
console.log(`${stories.length} stories checked, ${violations.length} violations`);
for (const v of violations) console.log("  " + v);
