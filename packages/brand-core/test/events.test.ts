import { readFileSync } from "node:fs";
import { describe, expect, it } from "bun:test";
import { BANNER_EVENT } from "../src/banner";
import { BRAND_EVENTS, type BrandEventPiece } from "../src/events";
import { RAIL_CHANGE_EVENT } from "../src/rail";
import { TAB_STRIP_CHANGE_EVENT } from "../src/tab-strip";

const twins: Record<BrandEventPiece, { files: string[]; markers?: string[] }> = {
  AskAiBar: { files: ["brand-astro/src/blocks/content/ask-ai-bar.astro"] },
  Banner: { files: ["brand-astro/src/components/banner.astro"], markers: ["BANNER_EVENT"] },
  CatalogCard: { files: ["brand-astro/src/components/catalog-card.astro"] },
  CommandPalette: { files: ["brand-astro/src/components/command-palette.astro"] },
  CommentList: { files: ["brand-astro/src/components/comment-list.astro"] },
  CommentThread: { files: ["brand-astro/src/components/comment-composer.astro"] },
  ConsentBanner: { files: ["brand-astro/src/components/consent-banner.astro"] },
  ContactForm: { files: ["brand-astro/src/components/contact-form.astro"] },
  CopyButton: { files: ["brand-astro/src/components/copy-button.astro"] },
  DocsSearch: { files: ["brand-astro/src/blocks/content/docs-search.astro"] },
  FeedbackWidget: { files: ["brand-astro/src/components/feedback-widget.astro"] },
  FileDrop: { files: ["brand-astro/src/components/file-drop.astro"] },
  FileDropRemove: { files: ["brand-astro/src/components/file-drop.astro"] },
  InstallBlock: { files: ["brand-astro/src/blocks/content/install-block.astro"] },
  NotificationList: { files: ["brand-astro/src/components/notification-list.astro"] },
  Rail: { files: ["brand-astro/src/components/rail.astro"], markers: ["bindRail"] },
  TabStrip: { files: ["brand-astro/src/components/tab-strip.astro"], markers: ["bindTabStrip"] },
  ThemeToggle: { files: ["brand-astro/src/components/theme-toggle.astro"] },
};

const twinSource = (piece: BrandEventPiece) =>
  twins[piece].files.map((file) => readFileSync(new URL(`../../${file}`, import.meta.url), "utf8")).join("\n");

async function loadedWith(outputs: (Blob & { path: string })[], entry: string) {
  const files = new Map(outputs.map((output) => [output.path.split("/").at(-1) ?? "", output]));
  const queue = [entry];
  const seen = new Map<string, string>();
  for (const name of queue) {
    const file = files.get(name);
    if (!file || seen.has(name)) continue;
    const text = await file.text();
    seen.set(name, text);
    for (const found of text.matchAll(/from\s*"\.\/([^"]+)"/g)) queue.push(found[1] ?? "");
  }
  return [...seen.values()].join("\n");
}

describe("BRAND_EVENTS", () => {
  it("ships no banner, rail or tab strip runtime with the event names", async () => {
    const source = (name: string) => new URL(`../src/${name}.ts`, import.meta.url).pathname;
    const entrypoints = ["events", "banner", "rail", "tab-strip"].map(source);
    const built = await Bun.build({ entrypoints, target: "browser", splitting: true });
    const code = await loadedWith(built.outputs, "events.js");
    expect(code).toContain(BRAND_EVENTS.Rail.event);
    expect(code).not.toMatch(/localStorage|addEventListener|querySelector|getBoundingClientRect/);
  });

  it("keeps the event names exported from the modules that fire them", () => {
    expect([BANNER_EVENT, RAIL_CHANGE_EVENT, TAB_STRIP_CHANGE_EVENT]).toEqual([
      BRAND_EVENTS.Banner.event,
      BRAND_EVENTS.Rail.event,
      BRAND_EVENTS.TabStrip.event,
    ]);
  });

  it("gives every piece a unique event name", () => {
    const names = Object.values(BRAND_EVENTS).map((entry) => entry.event);
    expect(new Set(names).size).toBe(names.length);
  });

  it("names a camelCase callback and a detail shape for every piece", () => {
    for (const entry of Object.values(BRAND_EVENTS)) {
      expect(entry.callback).toMatch(/^on[a-z]+$/);
      expect(entry.detail).toMatch(/^\{ .+ \}$/);
    }
  });

  it("is dispatched by the Astro twin of every piece", () => {
    for (const piece of Object.keys(BRAND_EVENTS) as BrandEventPiece[]) {
      const source = twinSource(piece);
      const markers = twins[piece].markers ?? [`BRAND_EVENTS.${piece}`, BRAND_EVENTS[piece].event];
      const found = markers.some((marker) => source.includes(marker));
      expect(found, `${piece} Astro twin should dispatch ${BRAND_EVENTS[piece].event}`).toBe(true);
    }
  });
});
