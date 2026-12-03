// The signed card: a link card with four pinned corners. Wordmark top left, date top right, host bottom left, mark bottom
// right, all 44px from the edges and placed by their ink, so letters (not line boxes) touch those lines. The title sits
// alone between the rows, with the page's own intro under it when it has one.
//
// A cover joins as one picture right of center, blurred where it runs under the text and sharp on the right; a page
// without one gets the hero rings on the right instead.
import { logoDefaults } from "../../../packages/brand-core/src/logo.ts"
import { arcs, hash, rng } from "../../../packages/brand-core/src/motion/rings.ts"
import {
  background,
  type Ctx,
  mark,
  measure,
  png,
  wordmark,
  wrap,
} from "./parts.ts"

type Page = Record<string, string>
type Color = ReturnType<Ctx["color"]>

export type SignedCard = {
  width: number
  height: number
  site: { name: string; byline?: string; symbol: string; host: string }
  title: string
  /** The title's last word in the accent color, like a home page's h1. */
  accent?: boolean
  lede?: string
  date?: string
  /** Printed after the host, for pages other than home. */
  path?: string
  cover?: { data: Uint8Array; mime: string; look?: Partial<CoverLook> }
  /** The corners' distance from the card's edges; the brand's is 44. */
  pad?: number
  /** Seeds the rings of a card without a cover; the same seed always draws the same rings. */
  rings?: string
}

/** How a cover sits on the card. Positions are fractions of the card's width. */
export type CoverLook = {
  /** Where the picture's center sits. */
  center: number
  /** The picture's height as a multiple of the card's. */
  zoom: number
  /** Which part shows when zoomed: 0 the top, 1 the bottom. */
  y: number
  /** Blurred left of `soft`, sharp right of `sharp`, one into the other between. */
  soft: number
  sharp: number
  /** Blur radius in px; 0 fades the picture without blurring it. */
  blur: number
  /** The picture fades in from the left: invisible at `fadeFrom`, whole at `fadeTo`, both from the card's left edge. */
  fadeFrom: number
  fadeTo: number
  /** How much page color dims the part under the text, 0 to 1. */
  veil: number
}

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
}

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
  // The sharp picture fills the right 60%; its first 30% melts into the frost.
  cover: { aspect: 16 / 9, text: 0.5 },
  rings: { box: 540, text: 0.58 },
  pill: { x: 16, y: 10, fill: 0.72, edge: 0.14 },
} as const

const round = (x: number) => Number(x.toFixed(2))
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const attrs = (size: number, weight = 400, tracking = 0) =>
  `font-family="Onest" font-weight="${weight}" font-size="${round(size)}" letter-spacing="${round(tracking * size)}"`
const withAlpha = (c: Color, alpha: number): Color => ({ ...c, alpha })
/** A color's hex alone, for gradient stops, which take their opacity separately. */
const svgHex = (ctx: Ctx, c: Color) =>
  /fill="([^"]+)"/.exec(ctx.svgPaint({ ...c, alpha: 1 }))?.[1] ?? "#000"

/** The advance of "0" at a size: CSS's ch. */
function ch(ctx: Ctx, size: number): number {
  return measure(ctx, "00", { size }).width - measure(ctx, "0", { size }).width
}

/** Wraps into as few lines as greedy wrapping needs, then evens them out like text-wrap: balance. */
function balance(
  ctx: Ctx,
  str: string,
  o: { size: number; weight?: number; tracking?: number },
  maxWidth: number,
): string[] {
  const lines = wrap(ctx, str, o, maxWidth)
  if (lines.length < 2) return lines
  let lo = 0
  let hi = maxWidth
  while (hi - lo > 1) {
    const mid = (lo + hi) / 2
    if (wrap(ctx, str, o, mid).length > lines.length) lo = mid
    else hi = mid
  }
  return wrap(ctx, str, o, hi)
}

/** The hero rings exactly as the Rings component draws them (viewBox 520×440, center 440,225), scaled into a box. */
function rings(ctx: Ctx, page: Page, seed: string, x: number, y: number, width: number): string {
  const k = width / 520
  const random = rng(hash(seed) + 7)
  const accent = 3 + Math.floor(random() * 3)
  const list = arcs(random, {
    cx: 440,
    cy: 225,
    radii: Array.from({ length: 11 }, (_, i) => 34 + i * 34),
    accent,
    accentGap: 0.52,
    gap: [0.06, 0.3],
  })
  const faint = ctx.svgPaint(ctx.color(page, "line"), "stroke")
  const orange = ctx.color(page, "primary")
  const body = list
    .map((a) => {
      const stroke = a.accent ? ctx.svgPaint(orange, "stroke") : faint
      const circle = `<circle cx="440" cy="225" r="${a.r}" fill="none" ${stroke} stroke-width="${a.accent ? 3 : 1.25}" stroke-linecap="round" stroke-dasharray="${a.dash}" transform="rotate(${a.rotate} 440 225)"/>`
      return a.end
        ? `${circle}<circle cx="${a.end[0]}" cy="${a.end[1]}" r="7" ${ctx.svgPaint(orange)}/>`
        : circle
    })
    .join("\n")
  // Clipped to the picture's own box, as the component's svg clips it.
  return `<defs><clipPath id="ring-box"><rect x="0" y="0" width="520" height="440"/></clipPath></defs><g transform="translate(${round(x)} ${round(y)}) scale(${round(k)})"><g clip-path="url(#ring-box)">${body}</g></g>`
}

/**
 * The cover: one picture, its center right of the card's. Where it runs under the text it is blurred and dimmed, and
 * it comes into focus toward the right. Both layers are the same picture in the same place, so the blur never shows a
 * second, misaligned copy.
 */
function cover(
  ctx: Ctx,
  page: Page,
  c: NonNullable<SignedCard["cover"]>,
  W: number,
  H: number,
): string {
  const {
    center,
    zoom,
    y: yAlign,
    soft,
    sharp,
    blur,
    fadeFrom,
    fadeTo,
    veil,
  } = { ...coverLook, ...c.look }
  const href = `data:${c.mime};base64,${Buffer.from(c.data).toString("base64")}`
  const h = H * zoom
  const w = h * signed.cover.aspect
  const x = W * center - w / 2
  const y = (H - h) * yAlign
  const at = (grow: number) =>
    `x="${round(x - grow * signed.cover.aspect)}" y="${round(y - grow)}" width="${round(w + 2 * grow * signed.cover.aspect)}" height="${round(h + 2 * grow)}" preserveAspectRatio="xMidYMid slice"`
  const ramp = (id: string, x1: number, x2: number, from: number, to: number) =>
    `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${round(x1)}" y1="0" x2="${round(Math.max(x2, x1 + 1))}" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="${from}"/><stop offset="1" stop-color="#fff" stop-opacity="${to}"/></linearGradient>`
  const mask = (id: string, fill: string) =>
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect x="0" y="0" width="${W}" height="${H}" fill="url(#${fill})"/></mask>`
  const hex = svgHex(ctx, ctx.color(page, "background"))
  const dimEnd = Math.max(sharp, soft + 0.001)
  return [
    `<defs>`,
    `<filter id="soften" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${blur}"/></filter>`,
    // The picture fades in from the left, so it never ends in a hard line.
    ramp("edge-ramp", W * fadeFrom, W * fadeTo, 0, 1),
    mask("edge", "edge-ramp"),
    ramp("focus-ramp", W * soft, W * sharp, 0, 1),
    mask("focus", "focus-ramp"),
    `<linearGradient id="dim" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${round(W * dimEnd)}" y2="0"><stop offset="0" stop-color="${hex}" stop-opacity="${veil}"/><stop offset="${round(soft / dimEnd)}" stop-color="${hex}" stop-opacity="${veil}"/><stop offset="1" stop-color="${hex}" stop-opacity="0"/></linearGradient>`,
    `</defs>`,
    `<g mask="url(#edge)">`,
    // The blurred copy grows by two blur radii around the same center, so the blur never pulls in the picture's edges
    // under the blur the difference doesn't show.
    blur > 0
      ? `<g filter="url(#soften)"><image href="${href}" ${at(2 * blur)}/></g>`
      : `<image href="${href}" ${at(0)}/>`,
    `<image href="${href}" ${at(0)} mask="url(#focus)"/>`,
    `</g>`,
    // Under the text the page color dims the picture, so the words read.
    `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#dim)"/>`,
  ].join("\n")
}

/** Text whose ink starts at x, baseline at y; the last word may take the accent color. */
function line(
  ctx: Ctx,
  page: Page,
  str: string,
  x: number,
  y: number,
  size: number,
  weight: number,
  tracking: number,
  token: string,
  accentTail = false,
): string {
  const ink = measure(ctx, str, { size, weight, tracking })
  const paint = ctx.svgPaint(ctx.color(page, token))
  const split = accentTail ? str.lastIndexOf(" ") : -1
  const content =
    split === -1
      ? esc(str)
      : `${esc(str.slice(0, split + 1))}<tspan ${ctx.svgPaint(ctx.color(page, "primary"))}>${esc(str.slice(split + 1))}</tspan>`
  return `<text x="${round(x - ink.left)}" y="${round(y)}" ${attrs(size, weight, tracking)} xml:space="preserve" ${paint}>${content}</text>`
}

export function signedCardSvg(ctx: Ctx, page: Page, card: SignedCard): string {
  const { width: W, height: H, site } = card
  const { wordmarkSize, bylineScale, bylineGap, cornerSize, markSize } = signed
  const pad = card.pad ?? signed.pad
  const out: string[] = [background(ctx, page, W, H)]
  const inner = W - 2 * pad

  if (card.cover) out.push(cover(ctx, page, card.cover, W, H))
  else if (card.rings) {
    const box = signed.rings.box
    out.push(rings(ctx, page, card.rings, W - box, H / 2 - (440 * box) / 520 / 2, box))
  }

  // Top left: the wordmark and its byline on one baseline, the tops of their letters on the top line.
  const name = wordmark(ctx, page, site.name, { size: wordmarkSize })
  const nameInk = measure(ctx, site.name, {
    size: wordmarkSize,
    weight: logoDefaults.weight,
    tracking: logoDefaults.tracking,
  })
  const topBaseline = pad - nameInk.top
  out.push(name.svg(pad, topBaseline))
  if (site.byline)
    out.push(
      line(
        ctx,
        page,
        site.byline,
        pad + name.width + bylineGap,
        topBaseline,
        wordmarkSize * bylineScale,
        400,
        0,
        "muted-foreground",
      ),
    )

  // Top right: the date, its capitals on the top line. Over a sharp picture it sits on a small smoked pill.
  if (card.date) {
    const ink = measure(ctx, card.date, { size: cornerSize })
    if (card.cover) {
      const { x: px, y: py, fill, edge } = signed.pill
      const h = -ink.top + 2 * py
      const w = ink.width + 2 * px
      out.push(
        `<rect x="${round(W - pad - w)}" y="${pad}" width="${round(w)}" height="${round(h)}" rx="${round(h / 2)}" ${ctx.svgPaint(withAlpha(ctx.color(page, "background"), fill))} ${ctx.svgPaint(withAlpha(ctx.color(page, "foreground"), edge), "stroke")} stroke-width="1"/>`,
        line(
          ctx,
          page,
          card.date,
          W - pad - px - ink.width,
          pad + py - ink.top,
          cornerSize,
          400,
          0,
          "foreground",
        ),
      )
    } else {
      out.push(
        line(
          ctx,
          page,
          card.date,
          W - pad - ink.width,
          pad - ink.top,
          cornerSize,
          400,
          0,
          "muted-foreground",
        ),
      )
    }
  }

  // Bottom: the address's baseline on the bottom line, level with the mark's bottom edge.
  out.push(
    line(
      ctx,
      page,
      `${site.host}${card.path ?? ""}`,
      pad,
      H - pad,
      cornerSize,
      400,
      0,
      "muted-foreground",
    ),
  )
  out.push(
    `<g transform="translate(${W - pad - markSize} ${H - pad - markSize})">${mark(ctx, page, site.symbol, markSize)}</g>`,
  )

  // The title, and the intro under it, centered by their ink between the two rows.
  const t = signed.title
  const size = card.cover ? t.cover : card.rings ? t.rings : card.lede ? t.lede : t.plain
  const column = card.cover
    ? inner * signed.cover.text
    : card.rings
      ? inner * signed.rings.text
      : inner
  const opts = { size, weight: t.weight, tracking: t.tracking }
  const titleLines = balance(ctx, card.title, opts, Math.min(column, t.maxCh * ch(ctx, size)))
  const lead = t.leading * size
  const l = signed.lede
  const ledeLines = card.lede
    ? balance(ctx, card.lede, { size: l.size }, Math.min(column, l.maxCh * ch(ctx, l.size)))
    : []
  const ledeLead = l.leading * l.size

  const firstInk = measure(ctx, titleLines[0] ?? "", opts)
  const lastTitleInk = measure(ctx, titleLines.at(-1) ?? "", opts)
  // The intro's first baseline sits a gap below the title's last line box, as it does on the page.
  const ledeOffset =
    (titleLines.length - 1) * lead +
    (lead - size) / 2 +
    size * 0.25 +
    l.gap +
    (ledeLead - l.size) / 2 +
    l.size * 0.75
  const lastLedeInk = ledeLines.length
    ? measure(ctx, ledeLines.at(-1)!, { size: l.size })
    : undefined
  const inkTop = firstInk.top
  const inkBottom = lastLedeInk
    ? ledeOffset + (ledeLines.length - 1) * ledeLead + lastLedeInk.bottom
    : (titleLines.length - 1) * lead + lastTitleInk.bottom
  const bandTop = topBaseline
  const bandBottom = H - pad - markSize
  const baseline = (bandTop + bandBottom) / 2 - (inkTop + inkBottom) / 2

  titleLines.forEach((str, i) =>
    out.push(
      line(
        ctx,
        page,
        str,
        pad,
        baseline + i * lead,
        size,
        t.weight,
        t.tracking,
        "foreground",
        card.accent && i === titleLines.length - 1,
      ),
    ),
  )
  ledeLines.forEach((str, i) =>
    out.push(
      line(
        ctx,
        page,
        str,
        pad,
        baseline + ledeOffset + i * ledeLead,
        l.size,
        400,
        0,
        "muted-foreground",
      ),
    ),
  )

  return out.join("\n")
}

export function signedCard(ctx: Ctx, page: Page, card: SignedCard): Buffer {
  return png(ctx, card.width, card.height, signedCardSvg(ctx, page, card))
}
