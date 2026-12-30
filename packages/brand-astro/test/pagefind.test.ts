import { afterAll, describe, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolvePagefindBinary } from "../integration/pagefind.ts";

const workspace = mkdtempSync(join(tmpdir(), "brand-pagefind-"));
afterAll(() => rmSync(workspace, { recursive: true, force: true }));

const put = (file: string, text: string) => {
  mkdirSync(join(workspace, file, ".."), { recursive: true });
  writeFileSync(join(workspace, file), text);
};

put(
  "node_modules/pagefind/package.json",
  JSON.stringify({
    name: "pagefind",
    type: "module",
    bin: "lib/runner/bin.cjs",
    exports: { ".": { import: "./lib/index.js" } },
  }),
);
put("node_modules/pagefind/lib/runner/bin.cjs", "");
put("apps/site/package.json", "{}");

describe("resolvePagefindBinary", () => {
  it("finds a pagefind hoisted to the workspace root, whose exports have no require entry", () => {
    expect(resolvePagefindBinary(join(workspace, "apps/site"))).toBe(
      join(workspace, "node_modules/pagefind/lib/runner/bin.cjs"),
    );
  });
});
