import { describe, expect, it } from "bun:test";
import { unified } from "@astrojs/markdown-remark";
import type { AstroConfig, AstroIntegrationLogger } from "astro";
import { brandMarkdown, kitVersion } from "../integration/markdown.ts";

const logger = { warn: () => undefined } as unknown as AstroIntegrationLogger;

describe("Markdown cache key", () => {
  it("puts the kit version in the config that Astro serializes to decide if its Markdown is stale", () => {
    const own = unified();
    const config = { markdown: { processor: own } } as unknown as AstroConfig;
    brandMarkdown(config, logger);
    expect(JSON.stringify(own)).toContain(kitVersion());

    const added = brandMarkdown({ markdown: {} } as unknown as AstroConfig, logger);
    expect(JSON.stringify(added)).toContain(kitVersion());
  });

  it("adds the key once when the config is set up again", () => {
    const own = unified();
    const config = { markdown: { processor: own } } as unknown as AstroConfig;
    brandMarkdown(config, logger);
    brandMarkdown(config, logger);
    expect(JSON.stringify(own).split(kitVersion())).toHaveLength(2);
  });
});
