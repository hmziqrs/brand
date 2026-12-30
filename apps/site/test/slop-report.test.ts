import { describe, expect, test } from "bun:test";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { root } from "#src/lib/repo-root.ts";
import { slopFixture, slopReport } from "#src/lib/slop-report.ts";

describe("the linter output on the home page", () => {
  test("is what hmziq-brand check prints for the slop fixture", () => {
    const project = mkdtempSync(join(tmpdir(), "brand-slop-"));
    cpSync(join(slopFixture, "src"), join(project, "src"), { recursive: true });
    const cli = join(root, "packages/brand-check/bin/brand.ts");
    const printed = Bun.spawnSync([process.execPath, cli, "check"], { cwd: project }).stdout.toString().split("\n");
    rmSync(project, { recursive: true, force: true });

    const shown = slopReport.rows.map((row) => `${row.line}  error  ${row.text}${row.detail}`);
    expect(printed.slice(0, shown.length + 1)).toEqual([slopReport.file, ...shown]);
    expect(printed).toContain(slopReport.summary);
  });
});
