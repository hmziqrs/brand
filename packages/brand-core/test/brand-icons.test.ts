import { describe, expect, it } from "bun:test";
import * as brandIcons from "../src/brand-icons";

const expectedNames = [
  "siApple",
  "siBitcoin",
  "siBitcoincash",
  "siBluesky",
  "siBnbchain",
  "siBun",
  "siCardano",
  "siDevdotto",
  "siDiscord",
  "siDogecoin",
  "siEthereum",
  "siFacebook",
  "siGithub",
  "siGoogle",
  "siGooglecalendar",
  "siInstagram",
  "siLinkedin",
  "siLinux",
  "siLitecoin",
  "siMastodon",
  "siMedium",
  "siMonero",
  "siNpm",
  "siOptimism",
  "siPolygon",
  "siReddit",
  "siRust",
  "siSolana",
  "siStellar",
  "siSubstack",
  "siSui",
  "siTelegram",
  "siTether",
  "siThreads",
  "siTiktok",
  "siTon",
  "siTwitch",
  "siWhatsapp",
  "siWindows",
  "siX",
  "siXrp",
  "siYcombinator",
  "siYoutube",
  "siZcash",
] as const;

describe("brand icons", () => {
  it("exports all 44 brand glyphs with valid SVG move paths", () => {
    const keys = Object.keys(brandIcons).sort();
    expect(keys).toEqual([...expectedNames].sort());
    expect(keys).toHaveLength(44);
    for (const name of expectedNames) {
      const glyph = brandIcons[name];
      expect(typeof glyph.path).toBe("string");
      expect(glyph.path.length).toBeGreaterThan(0);
      expect(glyph.path).toMatch(/^M/i);
    }
  });
});
