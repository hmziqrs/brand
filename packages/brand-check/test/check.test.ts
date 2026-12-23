import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { checkHtml, checkSource, isLabel, type Finding } from "../index.ts";

let dir = "";
const write = (path: string, text: string) => {
  const file = join(dir, path);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);
  return file;
};

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-check-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("isLabel", () => {
  test("mono or tracked uppercase", () => {
    expect(isLabel("font-mono text-[11px] tracking-[0.14em] uppercase")).toBe(true);
    expect(isLabel("font-mono uppercase")).toBe(true);
    expect(isLabel("text-xs tracking-widest uppercase")).toBe(true);
    expect(isLabel("text-xs md:tracking-wide sm:uppercase")).toBe(true);
  });
  test("allowed lists", () => {
    expect(isLabel("text-sm font-medium uppercase")).toBe(false);
    expect(isLabel("font-mono text-sm")).toBe(false);
    expect(isLabel("tracking-tight uppercase")).toBe(false);
    expect(isLabel("tracking-[-0.02em] uppercase")).toBe(false);
    expect(isLabel("text-sm font-medium text-muted-foreground")).toBe(false);
  });
});

describe("checkSource", () => {
  test("colors, motion and labels with lines", async () => {
    const file = write(
      "src/a.astro",
      [
        "---",
        "---",
        '<p class="bg-green-500">x</p>',
        '<button class="hover:-translate-y-px">x</button>',
        '<span class="font-mono uppercase">x</span>',
        "<style>",
        "  .a:hover { transform: scale(1.1); }",
        "</style>",
      ].join("\n"),
    );
    const found = await checkSource([join(dir, "src")]);
    const summary = found.map((f) => `${f.rule}:${f.line}`).sort();
    expect(summary).toEqual(["colors:3", "labels:5", "motion:4", "motion:7"]);
    expect(found.every((f) => f.file === file)).toBe(true);
  });

  test("labels across a cn() call spanning lines", async () => {
    write(
      "multi/b.svelte",
      ["<span", "  class={cn(", '    "text-xs uppercase",', '    on && "tracking-wide",', "  )}", ">x</span>"].join(
        "\n",
      ),
    );
    const found = await checkSource([join(dir, "multi")], { rules: ["labels"] });
    expect(found.map((f) => f.line)).toEqual([2]);
  });

  test("exempt globs, gitignore style", async () => {
    write("ex/stock/a.css", ".a { color: #ffffff; }");
    write("ex/stock/keep/b.css", ".b { color: #ffffff; }");
    const found = await checkSource(["ex"], {
      rules: ["colors"],
      cwd: dir,
      exempt: ["ex/stock/**", "!ex/stock/keep/**"],
    });
    expect(found.map((f) => f.file.endsWith("keep/b.css"))).toEqual([true]);
  });

  test("scale: half steps, px/rem spacing and text", async () => {
    write(
      "scale/a.astro",
      [
        '<p class="p-4 gap-2 text-sm">ok</p>',
        '<p class="px-4.5 md:-mt-0.5">x</p>',
        '<p class="gap-[18px] text-[13px]">x</p>',
        '<p class="text-[0.42em] ml-[0.07em] text-[33cqw] max-w-[46rem] top-[0.4rem]">ok</p>',
        '<i class="size-3.5"></i>',
      ].join("\n"),
    );
    const found = await checkSource([join(dir, "scale")], { rules: ["scale"] });
    expect(found.map((f) => `${f.line}:${f.snippet}`)).toEqual([
      "2:px-4.5",
      "2:-mt-0.5",
      "3:gap-[18px]",
      "3:text-[13px]",
      "5:size-3.5",
    ]);
  });

  test("scale: tokens inside comments still count", async () => {
    write("scale-comment/a.ts", "// why: p-4.5 was the old step\nexport const x = 1");
    const found = await checkSource([join(dir, "scale-comment")], { rules: ["scale"] });
    expect(found.map((f) => f.snippet)).toEqual(["p-4.5"]);
  });

  test("suppressions run by default and are reported, not honored", async () => {
    write("suppress/a.ts", "// brand-check-ignore-next-line scale\nexport const a = 1");
    write("suppress/b.astro", '<div data-brand-allow="above-h1">x</div>');
    const found = await checkSource([join(dir, "suppress")]);
    expect(
      found.filter((f) => f.rule === "suppressions").map((f) => `${f.file.endsWith("a.ts") ? "a" : "b"}:${f.line}`),
    ).toEqual(["a:1", "b:1"]);
  });

  test("comments: why: invariants and deprecated migrations are allowed", async () => {
    write(
      "comments/ok.ts",
      [
        "// why: the paid-license rule lives in the site config",
        "export const a = 1",
        "",
        "/** @deprecated */",
        "export const legacy = a",
        "",
        "/**",
        " * @deprecated use `a` instead",
        " */",
        "export const b = a",
      ].join("\n"),
    );
    write("comments/bad.ts", "// just a note\nexport const c = 1");
    const found = await checkSource([join(dir, "comments")], { rules: ["comments"] });
    expect(found.map((f) => `${f.file.endsWith("bad.ts") ? "bad" : "ok"}:${f.line}:${f.snippet}`)).toEqual([
      "bad:1:just a note",
    ]);
  });

  test("missing roots reject", () =>
    expect(checkSource([join(dir, "nope")])).rejects.toMatchObject({ code: "ENOENT" }));

  test("skips node_modules", async () => {
    write("nm/node_modules/x/a.css", ".a { color: #ffffff; }");
    expect(await checkSource([join(dir, "nm")])).toEqual([]);
  });
});

describe("motion and scale: state, theme and weight shifts", () => {
  test("font weight and box utilities under state variants", async () => {
    write(
      "shift/a.astro",
      [
        '<p class="data-active:font-medium">x</p>',
        '<p class="aria-[current=page]:font-medium">x</p>',
        '<p class="dark:font-semibold">x</p>',
        '<p class="group-hover/item:px-4">x</p>',
        '<p class="hover:border-2">x</p>',
        '<p class="hover:border-primary">x</p>',
        '<p class="hover:bg-muted">x</p>',
        '<p class="font-medium">x</p>',
      ].join("\n"),
    );
    const found = await checkSource([join(dir, "shift")], { rules: ["motion"] });
    expect(found.map((f) => `${f.line}:${f.snippet}`)).toEqual([
      "1:data-active:font-medium",
      "2:aria-[current=page]:font-medium",
      "3:dark:font-semibold",
      "4:group-hover/item:px-4",
      "5:hover:border-2",
    ]);
  });

  test("css: nested interaction blocks catch scale, translate and font-weight", async () => {
    write(
      "shift-css/a.css",
      [
        "a { &:hover { scale: 1.05 } }",
        ".b:focus-visible { font-weight: 600; }",
        ".c:active { translate: 0 -1px; }",
        ".d { scale: 1.05 }",
      ].join("\n"),
    );
    const found = await checkSource([join(dir, "shift-css")], { rules: ["motion"] });
    expect(found.map((f) => `${f.line}:${f.snippet.trim()}`)).toEqual([
      "1:scale: 1.05",
      "2:font-weight: 600",
      "3:translate: 0 -1px",
    ]);
  });

  test("scale: weight tokens are 300, 400, 500 or 600", async () => {
    write("weight-bad/a.css", ".a {\n  --font-weight-normal: 450;\n}");
    write("weight-ok/a.css", ".a {\n  --font-weight-normal: 400;\n}");
    expect((await checkSource([join(dir, "weight-bad")], { rules: ["scale"] })).map((f) => f.snippet)).toEqual([
      "--font-weight-normal: 450",
    ]);
    expect(await checkSource([join(dir, "weight-ok")], { rules: ["scale"] })).toEqual([]);
  });

  test("scale: a size with a line height modifier", async () => {
    write(
      "leading/a.astro",
      [
        '<p class="text-sm/relaxed">x</p>',
        '<p class="text-foreground/80">x</p>',
        '<p class="text-sm/none">x</p>',
        '<p class="text-muted-foreground/70">x</p>',
      ].join("\n"),
    );
    const found = await checkSource([join(dir, "leading")], { rules: ["scale"] });
    expect(found.map((f) => `${f.line}:${f.snippet}`)).toEqual(["1:text-sm/relaxed"]);
  });
});

const page = (main: string) =>
  `<!doctype html><html><body><header data-slot="nav-bar" data-sticky><nav><a>Blog</a></nav></header><main>${main}</main></body></html>`;

describe("checkHtml", () => {
  test("above-h1 reports text and its slot", async () => {
    write(
      "html/post/index.html",
      page(
        '<article data-slot="post-header"><p data-slot="label">Engineering</p><a>Back</a><h1>Title</h1><p>Lede</p></article>',
      ),
    );
    const found = await checkHtml(join(dir, "html/post"), { rules: ["above-h1"] });
    expect(found.map((f) => [f.slot, f.snippet])).toEqual([
      ["label", "Engineering"],
      ["post-header", "Back"],
    ]);
  });

  test("above-h1 ignores hidden, sr-only, aria-hidden and site chrome", async () => {
    write(
      "html/ok/index.html",
      page(
        '<span class="sr-only">Skip</span><div hidden>h</div><i aria-hidden="true">*</i><script>x</script><h1>Title</h1>',
      ),
    );
    expect(await checkHtml(join(dir, "html/ok"))).toEqual([]);
  });

  test("above-h1 ignores complementary landmarks but reports a kicker", async () => {
    write("html/aside/index.html", page("<aside><button>Pages</button></aside><h1>T</h1>"));
    write("html/kicker/index.html", page("<p>Kicker</p><h1>T</h1>"));
    expect(await checkHtml(join(dir, "html/aside"), { rules: ["above-h1"] })).toEqual([]);
    expect((await checkHtml(join(dir, "html/kicker"), { rules: ["above-h1"] })).map((f) => f.snippet)).toEqual([
      "Kicker",
    ]);
  });

  test("finds pages under a gitignored dist root", async () => {
    const root = join(dir, "html-git");
    write("html-git/.gitignore", "dist/\n");
    write("html-git/dist/index.html", page("<p>Above</p><h1>T</h1>"));
    spawnSync("git", ["init", "-q"], { cwd: root });

    const found = await checkHtml(join(root, "dist"), { rules: ["above-h1"], cwd: root });

    expect(found.map((f) => f.rule)).toEqual(["above-h1"]);
  });

  test("labels on rendered classes with slot", async () => {
    write(
      "html/labels/index.html",
      page('<h1>T</h1><footer data-slot="site-footer"><p class="font-mono text-xs uppercase">Product</p></footer>'),
    );
    const found = await checkHtml(join(dir, "html/labels"));
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ rule: "labels", slot: "site-footer" });
  });

  test("footer-form reports forms inside site footer", async () => {
    write(
      "html/footer-form/index.html",
      page('<h1>T</h1><footer data-slot="site-footer"><form><input type="email" /></form></footer>'),
    );
    const found = await checkHtml(join(dir, "html/footer-form"), { rules: ["footer-form"] });
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ rule: "footer-form", slot: "site-footer" });
  });

  test("duplicate-lede reports utility page lede matching meta description", async () => {
    write(
      "html/dup-lede/index.html",
      '<!doctype html><html><head><meta name="description" content="About this site." /></head><body><main><section data-slot="site-page"><div data-slot="page-intro"><h1>About</h1><p data-slot="page-intro-lede">About this site.</p></div></section></main></body></html>',
    );
    const found = await checkHtml(join(dir, "html/dup-lede"), { rules: ["duplicate-lede"] });
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ rule: "duplicate-lede", slot: "page-intro-lede" });
  });

  test("duplicate-lede reports docs-title lede matching meta description", async () => {
    write(
      "html/dup-docs-lede/index.html",
      '<!doctype html><html><head><meta name="description" content="Empty block with actions." /></head><body><main><div data-slot="docs-title"><h1>Empty state</h1><p data-slot="docs-title-lede">Empty block with actions.</p></div></main></body></html>',
    );
    write(
      "html/dup-docs-lede-legacy/index.html",
      '<!doctype html><html><head><meta name="description" content="Empty block with actions." /></head><body><main><div data-slot="docs-title"><h1>Empty state</h1><p>Empty block with actions.</p></div></main></body></html>',
    );
    write(
      "html/dup-docs-lede-distinct/index.html",
      '<!doctype html><html><head><meta name="description" content="Empty block with actions." /></head><body><main><div data-slot="docs-title"><h1>Empty state</h1><p data-slot="docs-title-lede">Shown when a list has no items.</p></div></main></body></html>',
    );
    const modern = await checkHtml(join(dir, "html/dup-docs-lede"), { rules: ["duplicate-lede"] });
    expect(modern).toHaveLength(1);
    expect(modern[0]).toMatchObject({ rule: "duplicate-lede", slot: "docs-title-lede" });
    const legacy = await checkHtml(join(dir, "html/dup-docs-lede-legacy"), { rules: ["duplicate-lede"] });
    expect(legacy).toHaveLength(1);
    expect(legacy[0]).toMatchObject({ rule: "duplicate-lede", slot: "docs-title" });
    const distinct = await checkHtml(join(dir, "html/dup-docs-lede-distinct"), { rules: ["duplicate-lede"] });
    expect(distinct).toHaveLength(0);
  });
});

describe("cli", () => {
  const cli = join(import.meta.dir, "../bin/brand.ts");
  const run = (args: string[], cwd: string) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: "utf8" });

  test("exits 1 on errors, 0 when the rule is a warning", () => {
    const root = join(dir, "cli");
    write("cli/src/a.astro", '<span class="font-mono uppercase">x</span>');
    expect(run(["check"], root).status).toBe(1);
    expect(run(["check", "--warn", "labels"], root).status).toBe(0);
  });

  test("json format", () => {
    const root = join(dir, "cli-json");
    write("cli-json/src/a.css", ".a { color: #ffffff; }");
    const out = run(["check", "--format", "json"], root);
    expect(out.status).toBe(1);
    expect(JSON.parse(out.stdout)).toMatchObject({
      errors: 1,
      warnings: 0,
      findings: [{ rule: "colors", file: "src/a.css", line: 1 }],
    });
  });

  test("html default from dist", () => {
    const root = join(dir, "cli-dist");
    write("cli-dist/dist/index.html", page("<p>Above</p><h1>T</h1>"));
    const out = run(["check", "--format", "json"], root);
    expect(JSON.parse(out.stdout).findings.map((f: Finding) => f.rule)).toEqual(["above-h1"]);
  });
});
