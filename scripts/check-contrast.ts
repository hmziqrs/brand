import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contrastReport } from "../packages/brand-core/src/contrast.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path: string): string => readFileSync(join(root, path), "utf8");
const theme = ["packages/brand-core/palette.css", "packages/brand-core/system.css"].map(read).join("\n");
const report = contrastReport(theme, {
  palette: read("packages/brand-core/palette.css"),
  kit: read("packages/brand-astro/src/styles/kit.css"),
});

for (const result of report.results) {
  const mark = result.waived ? "waived" : result.pass ? "ok    " : "FAIL  ";
  console.log(
    `${mark} ${result.label.padEnd(38)} dark ${result.ratio.dark.toFixed(1).padStart(4)}  light ${result.ratio.light.toFixed(1).padStart(4)}  (min ${result.min})`,
  );
}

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
const waived = report.results.filter((result) => result.waived).length;
console.log(
  `\nAll ${report.results.length} pairs pass AA in dark and light${waived ? `; the ${waived} pairs drawn in the brand orange in dark` : ""}.`,
);
console.log("Light, dark and glass-dark agree on every non-color token.");
