import { describe, expect, it } from "bun:test";
import { loadLucideIcons as loadCoreLucideIcons } from "@hmziqrs/brand-core/vite";
import { loadLucideIcons, lucidePlugin, rewriteLucideImports } from "../integration/lucide.ts";
import { kitRoot } from "../integration/paths.ts";
import { join } from "node:path";

const icons = loadLucideIcons(kitRoot);

describe("rewriteLucideImports", () => {
  it("rewrites named icon imports from the barrel to per-icon modules", () => {
    const input = 'import { ArrowRight, Check } from "@lucide/astro";\n';
    expect(rewriteLucideImports(input, icons)).toBe(
      'import ArrowRight from "@lucide/astro/icons/arrow-right";\nimport Check from "@lucide/astro/icons/check";\n',
    );
  });

  it("keeps local aliases and resolves lucide icon aliases", () => {
    const input =
      'import { Link as LinkIcon, ArrowDownAZ, LucideCheck, CheckIcon, SortDesc } from "@lucide/astro/icons";\n';
    expect(rewriteLucideImports(input, icons)).toBe(
      [
        'import LinkIcon from "@lucide/astro/icons/link";',
        'import ArrowDownAZ from "@lucide/astro/icons/arrow-down-a-z";',
        'import LucideCheck from "@lucide/astro/icons/check";',
        'import CheckIcon from "@lucide/astro/icons/check";',
        'import SortDesc from "@lucide/astro/icons/arrow-down-wide-narrow";',
        "",
      ].join("\n"),
    );
  });

  it("handles multiline imports, comments inside braces, and trailing commas", () => {
    const input = 'import {\n  ArrowRight,\n  /* keep going */\n  Check,\n} from "@lucide/astro";\n';
    expect(rewriteLucideImports(input, icons)).toBe(
      'import ArrowRight from "@lucide/astro/icons/arrow-right";\nimport Check from "@lucide/astro/icons/check";\n',
    );
  });

  it("handles re-exports and minified statements without whitespace", () => {
    const input = 'const x=1}import{ArrowRight}from"@lucide/astro";export { Check as Tick } from "@lucide/astro";\n';
    expect(rewriteLucideImports(input, icons)).toBe(
      'const x=1}import ArrowRight from "@lucide/astro/icons/arrow-right";export { default as Tick } from "@lucide/astro/icons/check";\n',
    );
  });

  it("leaves non-icon exports, type-only imports, and inline type specifiers on the barrel", () => {
    const input = [
      'import type { IconProps } from "@lucide/astro";',
      'import { type IconProps as P, ArrowRight, createLucideIcon, Icon } from "@lucide/astro";',
      "",
    ].join("\n");
    expect(rewriteLucideImports(input, icons)).toBe(
      [
        'import type { IconProps } from "@lucide/astro";',
        'import ArrowRight from "@lucide/astro/icons/arrow-right";',
        'import { type IconProps as P, createLucideIcon, Icon } from "@lucide/astro";',
        "",
      ].join("\n"),
    );
  });

  it("never rewrites imports inside string or template literals", () => {
    const input = [
      "const a = `",
      'import { ArrowRight } from "@lucide/astro";',
      "`;",
      "const b = \"import { Check } from '@lucide/astro';\";",
      'import { Mail } from "@lucide/astro";',
    ].join("\n");
    expect(rewriteLucideImports(input, icons)).toBe(
      [
        "const a = `",
        'import { ArrowRight } from "@lucide/astro";',
        "`;",
        "const b = \"import { Check } from '@lucide/astro';\";",
        'import Mail from "@lucide/astro/icons/mail";',
      ].join("\n"),
    );
  });

  it("never desyncs on regex literals containing quotes or comment markers", () => {
    const input = [
      "const q = /['\"]|\\/\\//g;",
      "const r = () => { return /'unclosed/i; };",
      'import { Mail } from "@lucide/astro";',
    ].join("\n");
    expect(rewriteLucideImports(input, icons)).toBe(
      [
        "const q = /['\"]|\\/\\//g;",
        "const r = () => { return /'unclosed/i; };",
        'import Mail from "@lucide/astro/icons/mail";',
      ].join("\n"),
    );
  });

  it("rewrites @lucide/svelte barrel imports including prefixed, suffixed, and renamed aliases", () => {
    const svelteRoot = join(kitRoot, "..", "brand-svelte");
    const svelteIcons = loadCoreLucideIcons("@lucide/svelte", svelteRoot);
    const input = 'import { ArrowRight, Link as LinkIcon, LucideCheck, CheckIcon, SortDesc } from "@lucide/svelte";\n';
    expect(rewriteLucideImports(input, svelteIcons, "@lucide/svelte")).toBe(
      [
        'import ArrowRight from "@lucide/svelte/icons/arrow-right";',
        'import LinkIcon from "@lucide/svelte/icons/link";',
        'import LucideCheck from "@lucide/svelte/icons/check";',
        'import CheckIcon from "@lucide/svelte/icons/check";',
        'import SortDesc from "@lucide/svelte/icons/sort-desc";',
        "",
      ].join("\n"),
    );
  });

  it("skips files inside @lucide/astro itself", () => {
    const plugin = lucidePlugin({ root: kitRoot });
    const transform = plugin.transform as (code: string, id: string) => { code: string; map: null } | null;
    const code = 'import { ArrowRight } from "@lucide/astro";';
    expect(transform(code, "/repo/node_modules/@lucide/astro/src/lucide-astro.ts")).toBeNull();
    expect(transform(code, "/repo/src/page.astro")).toEqual({
      code: 'import ArrowRight from "@lucide/astro/icons/arrow-right";',
      map: null,
    });
  });
});
