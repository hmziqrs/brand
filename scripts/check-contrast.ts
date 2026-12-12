import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contrastPassSummary, contrastRows } from "../packages/brand-check/src/contrast-summary.ts";
import { contrastReport } from "../packages/brand-core/src/contrast.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path: string): string => readFileSync(join(root, path), "utf8");
const theme = ["packages/brand-core/palette.css", "packages/brand-core/system.css"].map(read).join("\n");
const report = contrastReport(theme, {
  palette: read("packages/brand-core/palette.css"),
  kit: read("packages/brand-astro/src/styles/kit.css"),
});

for (const row of contrastRows(report.results)) console.log(row);

for (const gap of report.gaps) console.error(`palette  ${gap.mode}: missing ${gap.tokens.join(", ")}`);
for (const problem of report.parity) console.error(`parity  ${problem}`);

if (report.failed.length) {
  console.error(`\n${report.failed.length} pair(s) below AA. Adjust the colors in packages/brand-core/palette.css.`);
}
if (report.gaps.length) {
  console.error(
    `\n${report.gaps.length} palette mode(s) miss required tokens: set them in packages/brand-core/palette.css.`,
  );
}
if (report.parity.length) {
  console.error(
    `\n${report.parity.length} token(s) differ between themes without being colors. Themes may only change colors: fix packages/brand-core/palette.css.`,
  );
}
if (!report.pass) process.exit(1);
console.log(`\n${contrastPassSummary(report.results)}`);
console.log("Light, dark and glass-dark agree on every non-color token.");
