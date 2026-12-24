import { describe, expect, test } from "bun:test";
import { buildIco, buildZip, crc32 } from "#src/lib/icon-generator/archive.ts";
import { slugifyName } from "#src/lib/icon-generator/export.ts";
import { loadTexture } from "#src/lib/icon-generator/raster.ts";
import { buildIconSvg, cornerRadius, parseSvgArtwork } from "#src/lib/icon-generator/svg.ts";
import { defaultIconConfig } from "#src/lib/icon-generator/types.ts";

describe("icon-generator svg", () => {
  test("computes expected corner radius per shape", () => {
    expect(cornerRadius("circle", 512)).toBe(256);
    expect(cornerRadius("rounded", 512)).toBeCloseTo(112.64, 2);
    expect(cornerRadius("square", 512)).toBe(0);
  });

  test("builds circular social icon SVG with brand standard monogram and square", () => {
    const svg = buildIconSvg({ ...defaultIconConfig, shape: "circle" }, { size: 512 });
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(svg).toContain('<circle cx="256" cy="256" r="256"');
    expect(svg).toContain(">Hq</text>");
    expect(svg).toContain("<rect ");
  });

  test("builds 22% rounded brand tile SVG", () => {
    const svg = buildIconSvg({ ...defaultIconConfig, shape: "rounded" }, { size: 512 });
    expect(svg).toContain('rx="112.64"');
  });

  test("embeds material clipPath, radial scrim, and ingot rim when material surface is selected", () => {
    const svg = buildIconSvg(
      { ...defaultIconConfig, shape: "circle", surface: "copper-sweep" },
      { size: 512, textureDataUri: "data:image/jpeg;base64,AAA" },
    );
    expect(svg).toContain("<clipPath");
    expect(svg).toContain("<radialGradient");
    expect(svg).toContain("<linearGradient");
    expect(svg).toContain('href="data:image/jpeg;base64,AAA"');
  });

  test("parses and sanitizes uploaded SVG artwork", () => {
    const raw = '<svg viewBox="0 0 24 24"><script>alert(1)</script><path d="M0 0h24v24H0z" onclick="evil()"/></svg>';
    const parsed = parseSvgArtwork(raw);
    expect(parsed).not.toBeNull();
    expect(parsed?.viewBox).toEqual({ minX: 0, minY: 0, width: 24, height: 24 });
    expect(parsed?.body).not.toContain("<script");
    expect(parsed?.body).not.toContain("onclick");
    expect(parsed?.body).toContain('<path d="M0 0h24v24H0z"');
  });

  test("renders custom SVG mode into centered icon", () => {
    const svg = buildIconSvg(
      {
        ...defaultIconConfig,
        source: "svg",
        svgRaw: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>',
      },
      { size: 512 },
    );
    expect(svg).toContain("scale(");
    expect(svg).toContain('<circle cx="12" cy="12" r="10"/>');
    expect(svg).not.toContain(">Hq</text>");
  });
});

describe("icon-generator materials", () => {
  test("asks for a material again after it failed to load", async () => {
    let requests = 0;
    const { Image } = globalThis;
    globalThis.Image = class {
      onerror = () => {};
      set src(_: string) {
        requests++;
        queueMicrotask(() => this.onerror());
      }
    } as unknown as typeof Image;
    try {
      await expect(loadTexture("copper-sweep")).rejects.toThrow("Failed to load image");
      await expect(loadTexture("copper-sweep")).rejects.toThrow("Failed to load image");
      expect(requests).toBe(2);
    } finally {
      globalThis.Image = Image;
    }
  });
});

describe("icon-generator archive", () => {
  test("computes standard IEEE CRC-32", () => {
    const bytes = new TextEncoder().encode("123456789");
    expect(crc32(bytes)).toBe(0xcbf43926);
  });

  test("builds valid multi-image ICO container", () => {
    const pngA = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
    const pngB = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 4, 5]);
    const ico = buildIco([
      { size: 16, bytes: pngA },
      { size: 32, bytes: pngB },
    ]);
    const view = new DataView(ico.buffer);
    expect(view.getUint16(0, true)).toBe(0);
    expect(view.getUint16(2, true)).toBe(1);
    expect(view.getUint16(4, true)).toBe(2);
    expect(ico[6]).toBe(16);
    expect(ico[22]).toBe(32);
    expect(ico.length).toBe(6 + 32 + pngA.length + pngB.length);
  });

  test("builds valid ZIP archive with local, central, and EOCD headers", () => {
    const a = new TextEncoder().encode("hello");
    const b = new TextEncoder().encode("world!");
    const zip = buildZip([
      { name: "a.txt", bytes: a },
      { name: "dir/b.txt", bytes: b },
    ]);
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    const eocdOffset = zip.length - 22;
    expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
    expect(view.getUint16(eocdOffset + 8, true)).toBe(2);
    expect(view.getUint16(eocdOffset + 10, true)).toBe(2);
  });

  test("slugifies project names cleanly", () => {
    expect(slugifyName("FreeOxide Core!")).toBe("freeoxide-core");
    expect(slugifyName("   ")).toBe("brand");
  });
});
