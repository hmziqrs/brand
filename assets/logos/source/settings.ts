// Logos target settings (assets.md phases 2–3): export sizes, the outline font, and icon-pack geometry.
// Every value here is part of what check:assets proves current.

export const settings = {
  // Font Node outlines with (assets/fonts): Onest 600, the weight the Wordmark and Mark components use.
  fonts: ["onest-latin-600-normal.ttf"],
  markSizes: [16, 32, 48, 64, 128, 256, 512, 1024],
  wideSizes: [512, 1024],
  // SVG masters: tile at 512, wordmarks and lockups at this font size.
  tileViewBox: 512,
  wordmarkViewBox: 100,
  // Favicon pack: ICO holds 16/32/48, apple-touch 180, Android 192/512 plus a maskable 512.
  faviconViewBox: 32,
  faviconPngSizes: [16, 32, 48],
  appleTouch: { size: 180, content: 0.66 },
  androidSizes: [192, 512],
  // Maskable ink sits inside a square under 56.6% of the canvas, which fits the W3C safe circle (radius 40%).
  maskable: { size: 512, content: 0.54 },
  lockup: { tileSize: 120, wordmarkSize: 100, gap: 44 },
}
