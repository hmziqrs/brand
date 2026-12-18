import { describe, expect, test } from "bun:test";
import { fallbacks, labels } from "../src/rules/labels.ts";

const snippets = (found: { snippet?: string }[]) => found.map((finding) => finding.snippet);

describe("labels: English fallbacks", () => {
  test("flags a capitalised English word or phrase after ?? or ||", () => {
    const source = [
      'const subject = labels?.subject ?? "Subject";',
      'const title = props.title || "Field notes";',
      "const status = notice ?? `Loaded ${file.name}.`;",
    ].join("\n");
    expect(snippets(fallbacks("a.svelte", source))).toEqual([
      '?? "Subject"',
      '|| "Field notes"',
      "?? `Loaded ${file.name}.`",
    ]);
  });

  test("ignores class strings, ids, urls, codes and lowercase tokens", () => {
    const source = [
      'const cols = columns[count] ?? "grid-cols-2 md:grid-cols-4";',
      'const id = uid ?? "section-1";',
      'const href = link ?? "/docs";',
      'const src = url || "https://example.com";',
      'const ticker = name ?? "ETH";',
      'const brand = name || "GitHub";',
      'const preset = preset ?? "copper-sweep";',
      'const all = root.dataset.all ?? "";',
    ].join("\n");
    expect(fallbacks("a.svelte", source)).toEqual([]);
  });

  test("flags a sentence fallback", () => {
    const source = 'const name = label ?? "A sun rising over the horizon, with rings of light around it";';
    expect(snippets(fallbacks("a.astro", source))).toEqual([
      '?? "A sun rising over the horizon, with rings of light around it"',
    ]);
  });

  test("reports one finding per line when a class list and a fallback share it", () => {
    const source = '<p class="font-mono uppercase tracking-wider">{label ?? "Subject"}</p>';
    expect(labels("/repo/packages/brand-astro/src/components/a.astro", source)).toHaveLength(1);
  });

  test("ignores fallbacks in comments", () => {
    const source = '// const label = labels?.subject ?? "Subject";';
    expect(fallbacks("a.ts", source)).toEqual([]);
  });

  test("runs only on kit component source, not stories, tests or starters", () => {
    const source = 'const label = labels?.subject ?? "Subject";';
    expect(labels("/repo/packages/brand-svelte/src/lib/components/a.svelte", source).map((f) => f.snippet)).toEqual([
      '?? "Subject"',
    ]);
    expect(labels("/repo/packages/brand-astro/src/components/a.astro", source)).toHaveLength(1);
    expect(labels("/repo/packages/brand-svelte/src/lib/components/a.stories.svelte", source)).toEqual([]);
    expect(labels("/repo/packages/brand-astro/src/components/a.test.ts", source)).toEqual([]);
    expect(labels("/repo/boilerplates/astro-app/src/pages/privacy.astro", source)).toEqual([]);
    expect(labels("/repo/packages/brand-core/src/donate/wallets.ts", source)).toEqual([]);
  });
});
