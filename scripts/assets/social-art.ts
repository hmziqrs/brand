import type { ContourPaint } from "./contour-webgl.ts";

export type Layout = {
  fade: [number, string][];
  avatarOpacity: number;
  avatarRadius: [number, number];
  coverRadius: [number, number];
  marks: Record<string, { width: number; height: number; mask: string }>;
};

export type SocialArt = {
  name: string;
  font?: string;
  logo: string;
  texture: Omit<ContourPaint, "width">;
  layout: Layout;
};

let loadedFont = false;

export async function renderSocialArt({ name, font, logo, texture, layout }: SocialArt) {
  if (!loadedFont && font) {
    const face = await new FontFace("Onest", "url(data:font/woff2;base64," + font + ")", { weight: "100 900" }).load();
    document.fonts.add(face);
    loadedFont = true;
  }
  async function image(url: string) {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  }
  const icon = await image("data:image/svg+xml;base64," + logo);
  function shade(g: CanvasRenderingContext2D, x: number, y: number, [rx, ry]: [number, number]) {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [stop, color] of layout.fade) gradient.addColorStop(stop, color);
    g.fillStyle = gradient;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  function avatar(g: CanvasRenderingContext2D, x: number, y: number) {
    const mark = layout.marks[name];
    if (!mark) throw new Error("No mark layout for " + name);
    shade(g, x, y, layout.avatarRadius);
    g.save();
    g.translate(x, y);
    g.scale(mark.width / 512, mark.height / 512);
    g.fillStyle = "#000";
    g.fill(new Path2D(mark.mask));
    g.drawImage(icon, -256, -256, 512, 512);
    g.restore();
  }
  function cover(g: CanvasRenderingContext2D, w: number, h: number) {
    g.scale(w / 1500, w / 1500);
    const cy = ((h / 2) * 1500) / w;
    shade(g, 750, cy, layout.coverRadius);
    const size = 146;
    g.font = "700 " + size + "px Onest";
    g.letterSpacing = -0.047 * size + "px";
    const m = g.measureText(name),
      sq = size * 0.345;
    const left = 750 - (m.width + sq + size * 0.08) / 2;
    const baseline = cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    g.fillStyle = "#f5f5f8";
    g.fillText(name, left, baseline);
    g.fillStyle = "#7258fa";
    g.fillRect(left + m.width + size * 0.08, baseline - sq, sq, sq);
  }
  function paint(w: number, h: number, profile: boolean) {
    const fullHeight = texture.height;
    const yOffset = (fullHeight - h) / 2;
    const bgCanvas = window.paintContourCanvas({ ...texture, width: w, height: h, fullHeight, yOffset });
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext("2d");
    if (!g) throw new Error("Canvas 2D unavailable");
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    g.globalAlpha = profile ? layout.avatarOpacity : 1;
    g.drawImage(bgCanvas, 0, 0);
    g.globalAlpha = 1;
    if (profile) avatar(g, w / 2, h / 2);
    else cover(g, w, h);
    return canvas.toDataURL();
  }
  return {
    "avatar.png": paint(1024, 1024, true),
    "twitter-cover.png": paint(1500, 500, false),
    "facebook-cover.png": paint(1640, 720, false),
  };
}
