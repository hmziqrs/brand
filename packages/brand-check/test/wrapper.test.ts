import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkSource } from "../index.ts";

let dir = "";
const write = (path: string, text: string) => {
  const file = join(dir, path);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);
  return file;
};
const wrapperFindings = (path: string, exempt?: string[]) =>
  checkSource([join(dir, path)], { rules: ["wrapper"], exempt });
const message = (inner: string) =>
  "Compose <" + inner + "> directly; add a recipe to families.json instead of a wrapper component";

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-check-wrapper-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("wrapper", () => {
  test("reports a svelte component whose root only adds a class to one kit component", async () => {
    const file = write(
      "wrap-svelte/ProjectCard.svelte",
      '<script lang="ts">\n  import Card from "./card.svelte";\n  let { children } = $props();\n</script>\n\n<Card class="p-6 rounded-xl" data-slot="project">{@render children?.()}</Card>\n',
    );
    const found = await wrapperFindings("wrap-svelte");
    expect(found.map((f) => [f.rule, f.file, f.line])).toEqual([["wrapper", file, 6]]);
    expect(found[0]?.message).toBe(message("Card"));
  });

  test("reports an astro component with one kit root and a fixed prop", async () => {
    const file = write(
      "wrap-astro/Notice.astro",
      '---\nimport Notice from "./notice.astro";\n---\n<Notice tone="info" class="mb-4"><slot /></Notice>\n',
    );
    const found = await wrapperFindings("wrap-astro");
    expect(found.map((f) => [f.file, f.line])).toEqual([[file, 4]]);
    expect(found[0]?.message).toBe(message("Notice"));
  });

  test("reports a kit root whose only control flow is one {#if}", async () => {
    write(
      "wrap-if/Gate.svelte",
      '<script>\n  import Card from "./card.svelte";\n  let { open } = $props();\n</script>\n<Card class="p-4">{#if open}<slot />{/if}</Card>',
    );
    expect((await wrapperFindings("wrap-if")).length).toBe(1);
  });

  test("reports a dotted namespace root such as Alert.Root", async () => {
    const file = write(
      "wrap-dotted/Note.svelte",
      '<script lang="ts">\n  import * as Alert from "./alert/index.js";\n</script>\n<Alert.Root class="mb-4" />\n',
    );
    const found = await wrapperFindings("wrap-dotted");
    expect(found.map((f) => [f.file, f.line])).toEqual([[file, 4]]);
    expect(found[0]?.message).toBe(message("Alert.Root"));
  });

  test("does not report a kit root that has its own children or text", async () => {
    write(
      "children/Rows.svelte",
      '<script>\n  import Card from "./card.svelte";\n</script>\n<Card class="p-4"><p>text</p></Card>',
    );
    write(
      "children/Text.svelte",
      '<script>\n  import Card from "./card.svelte";\n</script>\n<Card class="p-4">hello</Card>',
    );
    write(
      "children/Dotted.svelte",
      '<script>\n  import * as Alert from "./alert/index.js";\n</script>\n<Alert.Root class="p-4"><Alert.Title>t</Alert.Title></Alert.Root>',
    );
    expect(await wrapperFindings("children")).toEqual([]);
  });

  test("does not report a kit root with a computed prop", async () => {
    write(
      "computed/Tile.svelte",
      '<script>\n  import Card from "./card.svelte";\n  import { cn } from "./utils.js";\n  let { className, count } = $props();\n</script>\n<Card class={cn("p-4", className)} />\n<Card data-count={count + 1} />',
    );
    expect(await wrapperFindings("computed")).toEqual([]);
  });

  test("does not report a kit root that renames a prop", async () => {
    write(
      "renamed/Label.svelte",
      '<script>\n  import Notice from "./notice.svelte";\n  let { text } = $props();\n</script>\n<Notice title={text} />',
    );
    expect(await wrapperFindings("renamed")).toEqual([]);
  });

  test("reports a kit root whose class is the class passthrough", async () => {
    const file = write(
      "class-pass/Tile.svelte",
      '<script>\n  import Card from "./card.svelte";\n  let { className } = $props();\n</script>\n<Card class={className} />',
    );
    expect((await wrapperFindings("class-pass")).map((f) => f.file)).toEqual([file]);
  });

  test("passes a same-named prop and a spread through to the kit root", async () => {
    const file = write(
      "passthrough/Tile.svelte",
      '<script>\n  import Card from "./card.svelte";\n  let { tone, ...rest } = $props();\n</script>\n<Card {tone} {...rest} />',
    );
    expect((await wrapperFindings("passthrough")).map((f) => f.file)).toEqual([file]);
  });

  test("gives the Svelte and Astro notice twins the same verdict", async () => {
    write(
      "twin/notice.svelte",
      '<script>\n  import * as Alert from "./alert/index.js";\n  let { title, children } = $props();\n</script>\n<Alert.Root role="note" class="p-4">\n  <Alert.Title>{title}</Alert.Title>\n  {#if children}<Alert.Description>{@render children()}</Alert.Description>{/if}\n</Alert.Root>',
    );
    write(
      "twin/notice.astro",
      '---\nimport { Alert, AlertTitle } from "./alert/index.ts";\n---\n<Alert role="note" class="p-4">\n  <AlertTitle>{title}</AlertTitle>\n  <div><slot /></div>\n</Alert>\n',
    );
    expect(await wrapperFindings("twin")).toEqual([]);
  });

  test("skips vendored ui/ and starwind/ code", async () => {
    write(
      "vendored/ui/card/portal.svelte",
      '<script>\n  import Portal from "./portal.svelte";\n</script>\n<Portal {...portalProps}>x</Portal>',
    );
    write("vendored/starwind/input/Input.astro", '---\nimport Input from "./input.astro";\n---\n<Input class="p-2" />');
    expect(await wrapperFindings("vendored")).toEqual([]);
  });

  test("does not report a component that renders a native element root", async () => {
    write(
      "non-native/Panel.svelte",
      '<script>\n  import Card from "./card.svelte";\n</script>\n<div class="p-6"><Card>x</Card></div>',
    );
    expect(await wrapperFindings("non-native")).toEqual([]);
  });

  test("does not report a kit root that takes a dynamic prop or handler", async () => {
    write(
      "dynamic/Tone.svelte",
      '<script>\n  import Notice from "./notice.svelte";\n  let { tone } = $props();\n</script>\n<Notice {tone} onclick={() => {}}>x</Notice>',
    );
    write(
      "dynamic-prop/Tone.svelte",
      '<script>\n  import Notice from "./notice.svelte";\n  let { tone } = $props();\n</script>\n<Notice tone={tone}>x</Notice>',
    );
    expect(await wrapperFindings("dynamic")).toEqual([]);
    expect(await wrapperFindings("dynamic-prop")).toEqual([]);
  });

  test("does not report two roots", async () => {
    write(
      "two-roots/Pair.svelte",
      '<script>\n  import Card from "./card.svelte";\n</script>\n<Card class="p-4">a</Card>\n<Card class="p-4">b</Card>',
    );
    expect(await wrapperFindings("two-roots")).toEqual([]);
  });

  test("does not report a kit root that loops", async () => {
    write(
      "loop/List.svelte",
      '<script>\n  import Card from "./card.svelte";\n  let { items } = $props();\n</script>\n<Card class="p-4">{#each items as item}<span>{item}</span>{/each}</Card>',
    );
    expect(await wrapperFindings("loop")).toEqual([]);
  });

  test("allows a deprecated alias through the exempt list", async () => {
    const alias = write(
      "alias/calm-footer.svelte",
      '<script>\n  import SiteFooter from "./site-footer.svelte";\n</script>\n<SiteFooter variant="calm" />',
    );
    expect((await wrapperFindings("alias")).map((f) => f.file)).toEqual([alias]);
    expect(await wrapperFindings("alias", [alias])).toEqual([]);
  });
});
