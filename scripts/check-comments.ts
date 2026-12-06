import { existsSync } from "node:fs";
import { join, relative } from "node:path";
import { checkSource, type Finding } from "../packages/brand-check/index.ts";
import { exempt, root, roots, under } from "./brand-scopes.ts";

const missing = roots.comments.filter((path) => !existsSync(join(root, path)));
if (missing.length) {
  console.error(`check-comments: missing ${missing.join(", ")}`);
  process.exit(1);
}

const listed = await Bun.$`git ls-files -z -co --exclude-standard -- ${roots.comments}`.cwd(root).text();
const files = listed
  .split("\0")
  .filter((path) => path && under(roots.comments, path) && existsSync(join(root, path)))
  .map((path) => join(root, path));

const line = (f: Finding): string => `${relative(root, f.file)}:${f.line ?? 0}  ${f.rule}  ${f.snippet}`;
const findings = [
  ...(await checkSource(files, { rules: ["comments"], exempt: exempt.comments, cwd: root })),
  ...(await checkSource(files, { rules: ["suppressions"], exempt: exempt.suppressions, cwd: root })),
];

const example = (name: string) => join(root, "scripts/examples", name);
const failing = await checkSource([example("comments-failing.ts")], { rules: ["comments", "suppressions"] });
const passing = await checkSource([example("comments-passing.ts")], { rules: ["comments", "suppressions"] });
for (const rule of ["comments", "suppressions"]) {
  if (!failing.some((f) => f.rule === rule)) {
    console.error(`scripts/examples/comments-failing.ts no longer trips ${rule}.`);
    process.exit(1);
  }
}
if (passing.length) {
  console.error("scripts/examples/comments-passing.ts should pass but trips the check:");
  for (const f of passing) console.error("  " + line(f));
  process.exit(1);
}

const tested = `(self-test: ${failing.length} example violation${failing.length === 1 ? "" : "s"} caught)`;
if (findings.length) {
  for (const f of findings) console.error(`${line(f)}  (${f.message})`);
  console.error(`check-comments: ${findings.length} comment${findings.length === 1 ? "" : "s"} or suppression${findings.length === 1 ? "" : "s"}`);
  process.exit(1);
}
console.log(`check-comments: ok ${tested}`);
