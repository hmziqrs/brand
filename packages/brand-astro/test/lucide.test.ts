import { describe, expect, it } from "bun:test";
import { loadLucideIcons, lucidePlugin, rewriteLucideImports } from "../integration/lucide.ts";
import { kitRoot } from "../integration/paths.ts";

const icons = loadLucideIcons(kitRoot);

describe("rewriteLucideImports", () => {
  it("rewrites named icon imports from the barrel to per-icon modules", () => {
    const input = 'import { ArrowRight, Check } from "@lucide/astro";\n';
    expect(rewriteLucideImports(input, icons)).toBe(
      'import ArrowRight from "@lucide/astro/icons/arrow-right";\nimport Check from "@lucide/astro/icons/check";\n',
    );
  });

  it("keeps local aliases and resolves lucide icon aliases", () => {
    const input = 'import { Link as LinkIcon, ArrowDownAZ, LucideCheck, CheckIcon, SortDesc } from "@lucide/astro/icons";\n';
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

  it("handles multiline imports with trailing commas", () => {
    const input = 'import {\n  ArrowRight,\n  Check,\n} from "@lucide/astro";\n';
    expect(rewriteLucideImports(input, icons)).toBe(
      'import ArrowRight from "@lucide/astro/icons/arrow-right";\nimport Check from "@lucide/astro/icons/check";\n',
    );
  });

  it("leaves non-icon exports and type-only imports on the barrel", () => {
    const input = [
      'import type { IconProps } from "@lucide/astro";',
      'import { ArrowRight, createLucideIcon, Icon } from "@lucide/astro";',
      "",
    ].join("\n");
    expect(rewriteLucideImports(input, icons)).toBe(
      [
        'import type { IconProps } from "@lucide/astro";',
        'import ArrowRight from "@lucide/astro/icons/arrow-right";',
        'import { createLucideIcon, Icon } from "@lucide/astro";',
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
