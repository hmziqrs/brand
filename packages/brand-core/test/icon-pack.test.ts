import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "bun:test";
import { hmziqSites as family } from "../src/presets/hmziq";
import { iconContentType, iconPackFiles, webManifest } from "../src/icon-pack";

const iconsDir = (id: string) => fileURLToPath(new URL(`../../../assets/logos/exports/${id}/`, import.meta.url));

describe("icon pack", () => {
  it("names a content type for every pack file", () => {
    expect(iconContentType("favicon.svg")).toBe("image/svg+xml");
    expect(iconContentType("favicon.ico")).toBe("image/x-icon");
    expect(iconContentType("icon-192.png")).toBe("image/png");
    expect(iconContentType("site.webmanifest")).toBe("application/manifest+json");
    expect(iconContentType("x.bin")).toBe("application/octet-stream");
    for (const file of iconPackFiles) expect(iconContentType(file)).not.toBe("application/octet-stream");
  });

  it("builds the manifest for a base", () => {
    const pack = {
      name: "Blog",
      short_name: "Blog",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
      display: "standalone",
      background_color: "#0A0A0A",
      theme_color: "#0A0A0A",
    };
    const out = JSON.parse(webManifest(JSON.stringify(pack), { name: "My Blog", shortName: "Blog", base: "/blog/" }));
    expect(out).toMatchObject({
      name: "My Blog",
      short_name: "Blog",
      id: "/blog/",
      start_url: "/blog/",
      scope: "/blog/",
      display: "standalone",
      background_color: "#0A0A0A",
      theme_color: "#0A0A0A",
    });
    expect(out.icons.map((i: { src: string }) => i.src)).toEqual(["icon-192.png", "maskable-512.png"]);
    expect(out.icons[1].purpose).toBe("maskable");
    expect(JSON.parse(webManifest(pack, { name: "X" }))).toMatchObject({ short_name: "X", start_url: "/" });
  });

  it("ships every roster site's served files in logo exports", () => {
    for (const site of family) {
      for (const file of iconPackFiles) {
        const expected = file !== "favicon-light.svg" || site.material === null;
        expect(existsSync(iconsDir(site.id) + file), `${site.id}/${file}`).toBe(expected);
      }
      const manifest = JSON.parse(readFileSync(`${iconsDir(site.id)}site.webmanifest`, "utf8"));
      for (const icon of manifest.icons) expect(icon.src.startsWith("/")).toBe(false);
    }
  });

  it("gives the blog a dark light-page favicon", () => {
    const svg = readFileSync(`${iconsDir("blog")}favicon-light.svg`, "utf8");
    expect(svg).toMatch(/<rect [^>]*rx="[\d.]+" fill="#0A0A0A"\/>/);
    expect(svg).toMatch(/<path [^>]*fill="#FAFAFA"\/>/);
  });
});
