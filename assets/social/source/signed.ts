import { logoDefaults } from "../../../packages/brand-core/src/logo.ts";
import { arcs, hash, rng } from "../../../packages/brand-core/src/motion/rings.ts";
import { background, cachedPaint, type Ctx, mark, measure, png, pngAsync, wordmark, wrap } from "./parts.ts";

type Page = Record<string, string>;
type Color = ReturnType<Ctx["color"]>;

export type SignedCard = {
  width: number;
  height: number;
  site: { name: string; byline?: string; symbol: string; host: string };
  title: string;
  accent?: boolean;
  lede?: string;
  date?: string;
  path?: string;
  cover?: { data: Uint8Array; mime: string; look?: Partial<CoverLook> };
  pad?: number;
  rings?: string;
  logo?: SignedLogo;
  logoSize?: number;
  background?: SignedBackground;
};

export type SignedImage = { data: Uint8Array; mime: string };
export type SignedLogo = string | SignedImage;
export type FadeStop = { at: number; opacity: number };
export type SignedBackground = SignedImage & { fade?: readonly FadeStop[] };

export const backgroundFade: readonly FadeStop[] = [
  { at: 0, opacity: 0.8 },
  { at: 0.45, opacity: 0.68 },
  { at: 1, opacity: 0 },
];

export type CoverLook = {
  center: number;
  zoom: number;
  y: number;
  soft: number;
  sharp: number;
  blur: number;
  fadeFrom: number;
  fadeTo: number;
  veil: number;
};

export const coverLook: CoverLook = {
  center: 0.69,
  zoom: 1,
  y: 0,
  soft: 0.4,
  sharp: 0.63,
  blur: 12,
  fadeFrom: 0,
  fadeTo: 0.79,
  veil: 0.24,
};

export const signed = {
  pad: 44,
  wordmarkSize: 32,
  bylineScale: 0.72,
  bylineGap: 12,
  cornerSize: 20,
  markSize: 60,
  title: {
    cover: 58,
    rings: 64,
    lede: 68,
    plain: 72,
    leading: 1.05,
    tracking: -0.035,
    weight: 500,
    maxCh: 20,
  },
  lede: { size: 26, leading: 1.35, gap: 24, maxCh: 34 },
  cover: { aspect: 16 / 9, text: 0.5 },
  rings: { box: 540, text: 0.58 },
  logo: { width: 0.35 },
  pill: { x: 16, y: 10, fill: 0.72, edge: 0.14 },
} as const;

const round = (x: number) => Number(x.toFixed(2));
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attrs = (size: number, weight = 400, tracking = 0) =>
  `font-family="Onest" font-weight="${weight}" font-size="${round(size)}" letter-spacing="${round(tracking * size)}"`;
const withAlpha = (c: Color, alpha: number): Color => ({ ...c, alpha });
const svgHex = (ctx: Ctx, c: Color) => /fill="([^"]+)"/.exec(ctx.svgPaint({ ...c, alpha: 1 }))?.[1] ?? "#000";
const dataUrls = new WeakMap<Uint8Array, { mime: string; url: string }>();
const dataUrl = ({ data, mime }: SignedImage): string => {
  const hit = dataUrls.get(data);
  if (hit && hit.mime === mime) return hit.url;
  const url = `data:${mime};base64,${Buffer.from(data).toString("base64")}`;
  dataUrls.set(data, { mime, url });
  return url;
};

const trimmedLogos = new Map<string, SignedImage>();
const MAX_TRIMMED_LOGOS = 128;

function ch(ctx: Ctx, size: number): number {
  return measure(ctx, "00", { size }).width - measure(ctx, "0", { size }).width;
}

function balance(
  ctx: Ctx,
  str: string,
  o: { size: number; weight?: number; tracking?: number },
  maxWidth: number,
): string[] {
  const lines = wrap(ctx, str, o, maxWidth);
  if (lines.length < 2) return lines;
  const totalWidth = measure(ctx, str, o).width;
  let lo = Math.max(0, Math.floor(totalWidth / lines.length) - o.size);
  let hi = maxWidth;
  if (wrap(ctx, str, o, lo).length <= lines.length) lo = 0;
  while (hi - lo > 1) {
    const mid = (lo + hi) / 2;
    if (wrap(ctx, str, o, mid).length > lines.length) lo = mid;
    else hi = mid;
  }
  return wrap(ctx, str, o, hi);
}

function rings(ctx: Ctx, page: Page, seed: string, box: { x: number; y: number; width: number }): string {
  const { x, y, width } = box;
  const k = width / 520;
  const random = rng(hash(seed) + 7);
  const accent = 3 + Math.floor(random() * 3);
  const list = arcs(random, {
    cx: 440,
    cy: 225,
    radii: Array.from({ length: 11 }, (_, i) => 34 + i * 34),
    accent,
    accentGap: 0.52,
    gap: [0.06, 0.3],
  });
  const faint = ctx.svgPaint(ctx.color(page, "line"), "stroke");
  const brand = ctx.color(page, "brand");
  const body = list
    .map((a) => {
      const stroke = a.accent ? ctx.svgPaint(brand, "stroke") : faint;
      const circle = `<circle cx="440" cy="225" r="${a.r}" fill="none" ${stroke} stroke-width="${a.accent ? 3 : 1.25}" stroke-linecap="round" stroke-dasharray="${a.dash}" transform="rotate(${a.rotate} 440 225)"/>`;
      return a.end ? `${circle}<circle cx="${a.end[0]}" cy="${a.end[1]}" r="7" ${ctx.svgPaint(brand)}/>` : circle;
    })
    .join("\n");
  return `<defs><clipPath id="ring-box"><rect x="0" y="0" width="520" height="440"/></clipPath></defs><g transform="translate(${round(x)} ${round(y)}) scale(${round(k)})"><g clip-path="url(#ring-box)">${body}</g></g>`;
}

function cover(ctx: Ctx, page: Page, c: NonNullable<SignedCard["cover"]>, W: number, H: number): string {
  const { center, zoom, y: yAlign, soft, sharp, blur, fadeFrom, fadeTo, veil } = { ...coverLook, ...c.look };
  const href = dataUrl(c);
  const h = H * zoom;
  const w = h * signed.cover.aspect;
  const x = W * center - w / 2;
  const y = (H - h) * yAlign;
  const at = (grow: number) =>
    `x="${round(x - grow * signed.cover.aspect)}" y="${round(y - grow)}" width="${round(w + 2 * grow * signed.cover.aspect)}" height="${round(h + 2 * grow)}" preserveAspectRatio="xMidYMid slice"`;
  const ramp = (id: string, x1: number, x2: number, from: number, to: number) =>
    `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${round(x1)}" y1="0" x2="${round(Math.max(x2, x1 + 1))}" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="${from}"/><stop offset="1" stop-color="#fff" stop-opacity="${to}"/></linearGradient>`;
  const mask = (id: string, fill: string) =>
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect x="0" y="0" width="${W}" height="${H}" fill="url(#${fill})"/></mask>`;
  const hex = svgHex(ctx, ctx.color(page, "background"));
  const dimEnd = Math.max(sharp, soft + 0.001);
  return [
    `<defs>`,
    `<filter id="soften" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${blur}"/></filter>`,
    ramp("edge-ramp", W * fadeFrom, W * fadeTo, 0, 1),
    mask("edge", "edge-ramp"),
    ramp("focus-ramp", W * soft, W * sharp, 0, 1),
    mask("focus", "focus-ramp"),
    `<linearGradient id="dim" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${round(W * dimEnd)}" y2="0"><stop offset="0" stop-color="${hex}" stop-opacity="${veil}"/><stop offset="${round(soft / dimEnd)}" stop-color="${hex}" stop-opacity="${veil}"/><stop offset="1" stop-color="${hex}" stop-opacity="0"/></linearGradient>`,
    `</defs>`,
    `<g mask="url(#edge)">`,
    blur > 0
      ? `<g filter="url(#soften)"><image href="${href}" ${at(2 * blur)}/></g>`
      : `<image href="${href}" ${at(0)}/>`,
    `<image href="${href}" ${at(0)} mask="url(#focus)"/>`,
    `</g>`,
    `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#dim)"/>`,
  ].join("\n");
}

type BackdropBox = { width: number; height: number; from: "left" | "center" };

export function backdrop(ctx: Ctx, page: Page, image: SignedBackground, box: BackdropBox): string[] {
  const { width: W, height: H, from } = box;
  const picture = `<image href="${dataUrl(image)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;
  const stops = image.fade ?? backgroundFade;
  if (stops.length === 0) return [picture];
  const hex = svgHex(ctx, ctx.color(page, "background"));
  const list = stops.map((s) => `<stop offset="${s.at}" stop-color="${hex}" stop-opacity="${s.opacity}"/>`).join("");
  const gradient =
    from === "left"
      ? `<linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0">${list}</linearGradient>`
      : `<radialGradient id="fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${W / 2} ${H / 2}) scale(${round(0.4133 * W)} ${H / 2})">${list}</radialGradient>`;
  return [picture, `<defs>${gradient}</defs>`, `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#fade)"/>`];
}

function trimmed(ctx: Ctx, svg: string): SignedImage {
  const hit = trimmedLogos.get(svg);
  if (hit) return hit;
  const box = new ctx.Resvg(svg, { font: { loadSystemFonts: false } }).getBBox();
  if (!box || box.width <= 0 || box.height <= 0) throw new Error("The logo SVG draws nothing.");
  const { x, y, width, height } = box;
  const source = svg.replace(/<svg\b[^>]*>/, (tag) =>
    tag
      .replace(/\s(?:width|height|viewBox|preserveAspectRatio)\s*=\s*(?:"[^"]*"|'[^']*')/g, "")
      .replace(/^<svg/, `<svg width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}"`),
  );
  const out: SignedImage = { data: Buffer.from(source), mime: "image/svg+xml" };
  if (trimmedLogos.size >= MAX_TRIMMED_LOGOS) {
    const oldest = trimmedLogos.keys().next().value;
    if (oldest !== undefined) trimmedLogos.delete(oldest);
  }
  trimmedLogos.set(svg, out);
  return out;
}

function corner(ctx: Ctx, page: Page, card: SignedCard, pad: number): string {
  const { width: W, height: H, logo } = card;
  if (logo === undefined) {
    const size = signed.markSize;
    return `<g transform="translate(${W - pad - size} ${H - pad - size})">${mark(ctx, page, card.site.symbol, size)}</g>`;
  }
  const height = cornerHeight(card);
  const width = (W - 2 * pad) * signed.logo.width;
  const image = typeof logo === "string" ? trimmed(ctx, logo) : logo;
  return `<image href="${dataUrl(image)}" x="${round(W - pad - width)}" y="${round(H - pad - height)}" width="${round(width)}" height="${round(height)}" preserveAspectRatio="xMaxYMax meet"/>`;
}

function cornerHeight(card: SignedCard): number {
  return card.logo === undefined ? signed.markSize : (card.logoSize ?? signed.markSize);
}

type LineStyle = { size: number; weight: number; tracking: number; token: string; accentTail?: boolean };

function line(
  ctx: Ctx,
  page: Page,
  str: string,
  at: { x: number; y: number },
  { size, weight, tracking, token, accentTail = false }: LineStyle,
): string {
  const { x, y } = at;
  const ink = measure(ctx, str, { size, weight, tracking });
  const paint = cachedPaint(ctx, page, token);
  const split = accentTail ? str.lastIndexOf(" ") : -1;
  const content =
    split === -1
      ? esc(str)
      : `${esc(str.slice(0, split + 1))}<tspan ${cachedPaint(ctx, page, "brand")}>${esc(str.slice(split + 1))}</tspan>`;
  return `<text x="${round(x - ink.left)}" y="${round(y)}" ${attrs(size, weight, tracking)} xml:space="preserve" ${paint}>${content}</text>`;
}

function dateLines(
  ctx: Ctx,
  page: Page,
  card: SignedCard,
  layout: { W: number; pad: number; cornerSize: number },
): string[] {
  if (!card.date) return [];
  const { W, pad, cornerSize } = layout;
  const ink = measure(ctx, card.date, { size: cornerSize });
  if (!card.cover)
    return [
      line(
        ctx,
        page,
        card.date,
        { x: W - pad - ink.width, y: pad - ink.top },
        { size: cornerSize, weight: 400, tracking: 0, token: "muted-foreground" },
      ),
    ];
  const { x: px, y: py, fill, edge } = signed.pill;
  const h = -ink.top + 2 * py;
  const w = ink.width + 2 * px;
  const rect = `<rect x="${round(W - pad - w)}" y="${pad}" width="${round(w)}" height="${round(h)}" rx="${round(h / 2)}" ${ctx.svgPaint(withAlpha(ctx.color(page, "background"), fill))} ${ctx.svgPaint(withAlpha(ctx.color(page, "foreground"), edge), "stroke")} stroke-width="1"/>`;
  return [
    rect,
    line(
      ctx,
      page,
      card.date,
      { x: W - pad - px - ink.width, y: pad + py - ink.top },
      { size: cornerSize, weight: 400, tracking: 0, token: "foreground" },
    ),
  ];
}

function columnWidth(card: SignedCard, inner: number): number {
  if (card.cover) return inner * signed.cover.text;
  if (card.rings) return inner * signed.rings.text;
  return inner;
}

function titleSize(card: SignedCard): number {
  const t = signed.title;
  if (card.cover) return t.cover;
  if (card.rings) return t.rings;
  if (card.lede) return t.lede;
  return t.plain;
}

function backdropLayers(ctx: Ctx, page: Page, card: SignedCard): string[] {
  const { width: W, height: H } = card;
  const out: string[] = [background(ctx, page, W, H)];
  if (card.background) out.push(...backdrop(ctx, page, card.background, { width: W, height: H, from: "left" }));
  if (card.cover) out.push(cover(ctx, page, card.cover, W, H));
  else if (card.rings) {
    const box = signed.rings.box;
    out.push(rings(ctx, page, card.rings, { x: W - box, y: H / 2 - (440 * box) / 520 / 2, width: box }));
  }
  return out;
}

export function signedCardSvg(
  ctx: Ctx,
  page: Page,
  card: SignedCard,
  options: { omitBackdrop?: boolean } = {},
): string {
  const { width: W, height: H, site } = card;
  const { wordmarkSize, bylineScale, bylineGap, cornerSize } = signed;
  const pad = card.pad ?? signed.pad;
  const out: string[] = options.omitBackdrop ? [] : backdropLayers(ctx, page, card);
  const inner = W - 2 * pad;

  const name = wordmark(ctx, page, site.name, { size: wordmarkSize });
  const nameInk = measure(ctx, site.name, {
    size: wordmarkSize,
    weight: logoDefaults.weight,
    tracking: logoDefaults.tracking,
  });
  const topBaseline = pad - nameInk.top;
  out.push(name.svg(pad, topBaseline));
  if (site.byline)
    out.push(
      line(
        ctx,
        page,
        site.byline,
        { x: pad + name.width + bylineGap, y: topBaseline },
        { size: wordmarkSize * bylineScale, weight: 400, tracking: 0, token: "muted-foreground" },
      ),
    );

  out.push(...dateLines(ctx, page, card, { W, pad, cornerSize }));

  out.push(
    line(
      ctx,
      page,
      `${site.host}${card.path ?? ""}`,
      { x: pad, y: H - pad },
      { size: cornerSize, weight: 400, tracking: 0, token: "muted-foreground" },
    ),
  );
  out.push(corner(ctx, page, card, pad));

  const t = signed.title;
  const size = titleSize(card);
  const column = columnWidth(card, inner);
  const opts = { size, weight: t.weight, tracking: t.tracking };
  const titleLines = balance(ctx, card.title, opts, Math.min(column, t.maxCh * ch(ctx, size)));
  const lead = t.leading * size;
  const l = signed.lede;
  const ledeLines = card.lede
    ? balance(ctx, card.lede, { size: l.size }, Math.min(column, l.maxCh * ch(ctx, l.size)))
    : [];
  const ledeLead = l.leading * l.size;

  const firstInk = measure(ctx, titleLines[0] ?? "", opts);
  const lastTitleInk = measure(ctx, titleLines.at(-1) ?? "", opts);
  const ledeOffset =
    (titleLines.length - 1) * lead + (lead - size) / 2 + size * 0.25 + l.gap + (ledeLead - l.size) / 2 + l.size * 0.75;
  const lastLede = ledeLines.at(-1);
  const lastLedeInk = lastLede ? measure(ctx, lastLede, { size: l.size }) : undefined;
  const inkTop = firstInk.top;
  const inkBottom = lastLedeInk
    ? ledeOffset + (ledeLines.length - 1) * ledeLead + lastLedeInk.bottom
    : (titleLines.length - 1) * lead + lastTitleInk.bottom;
  const bandTop = topBaseline;
  const bandBottom = H - pad - cornerHeight(card);
  const baseline = (bandTop + bandBottom) / 2 - (inkTop + inkBottom) / 2;

  titleLines.forEach((str, i) =>
    out.push(
      line(
        ctx,
        page,
        str,
        { x: pad, y: baseline + i * lead },
        {
          size,
          weight: t.weight,
          tracking: t.tracking,
          token: "foreground",
          accentTail: card.accent && i === titleLines.length - 1,
        },
      ),
    ),
  );
  ledeLines.forEach((str, i) =>
    out.push(
      line(
        ctx,
        page,
        str,
        { x: pad, y: baseline + ledeOffset + i * ledeLead },
        { size: l.size, weight: 400, tracking: 0, token: "muted-foreground" },
      ),
    ),
  );

  return out.join("\n");
}

export type SignedSiteInput = {
  url: string;
  name: string;
  wordmark?: string;
  maker?: string | false;
};

export function signedSite(site: SignedSiteInput, symbol: string): SignedCard["site"] {
  const host = new URL(site.url).host;
  const name = site.wordmark ?? site.name;
  return site.maker ? { name, byline: site.maker, symbol, host } : { name, symbol, host };
}

export function signedPath(url: string, site: Pick<SignedSiteInput, "url">): string {
  const page = new URL(url, site.url);
  const path = page.pathname.replace(/\/+$/, "");
  return path === "" || path === "/" ? "" : path;
}

export function signedCard(ctx: Ctx, page: Page, card: SignedCard): Buffer {
  return png(ctx, card.width, card.height, signedCardSvg(ctx, page, card));
}

export function signedCardAsync(ctx: Ctx, page: Page, card: SignedCard): Promise<Buffer> {
  return pngAsync(ctx, card.width, card.height, signedCardSvg(ctx, page, card));
}
