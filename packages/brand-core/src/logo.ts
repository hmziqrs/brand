// Keep the .ts extension: type stripping resolves no extensionless specifiers,
// and the asset renderer runs this file directly under Node.
import { hash } from "./motion/rings.ts"

/**
 * A theme color by name (one of logoColors: "foreground", "primary",
 * "mark-square", "green"…), "current" for the text color around the logo,
 * "none" for nothing, or any CSS color typed out in full (hex, oklch(…)).
 */
export type LogoColor = string

export type SquareShape = "square" | "rounded" | "dot" | "diamond" | "bar" | "none"
export type SquareMove = "still" | "pulse" | "fade" | "ripple" | "blink" | "spin" | "bounce"
export type TextMove = "still" | "shimmer" | "wave" | "type"
export type SurfaceMove = "still" | "shimmer" | "breathe" | "drift"
export type MaterialPart = "both" | "mark" | "plate"

export type LogoLook = {
  /** The letters: Onest or JetBrains Mono. */
  font: "sans" | "mono"
  /** 300 to 600. */
  weight: number
  /** Letter spacing in em. */
  tracking: number
  lowercase: boolean
  color: LogoColor

  shape: SquareShape
  /** Its size, in em of the letters. */
  size: number
  /** Room before it, in em. */
  gap: number
  /** How far above the baseline it sits, in em. */
  lift: number
  square: LogoColor

  /** The mark: the tile's color ("none" for no tile). */
  tile: LogoColor
  symbol: LogoColor
  markSquare: LogoColor
  /** The tile's square, in em of the symbol. */
  markSize: number
  /** How round the tile's corners are, 0 (square) to 50 (a circle), in %. */
  corner: number
  /** The symbol's size on the tile, in em of the tile. */
  symbolSize: number

  /** A plate behind the wordmark ("none" for no plate). */
  plate: LogoColor
  /** Room inside the plate, in em. */
  platePad: number
  /** The plate's corners, in em. */
  plateCorner: number

  squareMove: SquareMove
  /** Seconds one move takes. */
  squareSeconds: number
  /** Seconds it rests before the next. */
  squareRest: number
  /** How big the move is, 0 to 1. */
  squareAmount: number

  textMove: TextMove
  textSeconds: number
  textRest: number
  textAmount: number
  shine: LogoColor
  /** How wide the shimmer is, as a share of the name. */
  shineWidth: number

  /** A shader material's still image on the tile and plate ("none" for plain color): a shader preset id. */
  material: string
  /** Which surfaces wear it. A plate appears for it even when the plate color is "none". */
  materialOn: MaterialPart
  /** How much of the material shows on the face, 0 (plain tile color, the material only in the border) to 1. */
  materialFill: number
  /** A border cut from the material, in em of the tile or the letters. 0 for none. */
  materialEdge: number
  /** How far into the material: 1 fits it to the tile's height or the plate's width. */
  materialZoom: number
  /** Which part of the material shows, 0 to 100 across and down. */
  materialX: number
  materialY: number

  surfaceMove: SurfaceMove
  surfaceSeconds: number
  surfaceRest: number
  surfaceAmount: number
  sheen: LogoColor

  /** Play every move once instead of over and over. */
  once: boolean
  /** Seconds before anything starts. */
  delay: number
}

export const logoDefaults: LogoLook = {
  font: "sans",
  weight: 600,
  tracking: -0.02,
  lowercase: false,
  color: "current",
  shape: "square",
  size: 0.36,
  gap: 0.07,
  lift: 0,
  square: "primary",
  tile: "foreground",
  symbol: "background",
  markSquare: "mark-square",
  markSize: 0.3,
  corner: 22,
  symbolSize: 0.42,
  plate: "none",
  platePad: 0.35,
  plateCorner: 0.25,
  squareMove: "still",
  squareSeconds: 1.6,
  squareRest: 2.4,
  squareAmount: 0.5,
  textMove: "still",
  textSeconds: 1.6,
  textRest: 3,
  textAmount: 0.5,
  shine: "mark-square",
  shineWidth: 0.25,
  material: "none",
  materialOn: "both",
  materialFill: 1,
  materialEdge: 0,
  materialZoom: 1.4,
  materialX: 50,
  materialY: 50,
  surfaceMove: "still",
  surfaceSeconds: 1.4,
  surfaceRest: 3.6,
  surfaceAmount: 0.5,
  sheen: "mark-square",
  once: false,
  delay: 0,
}

export const logoColors = ["current", "foreground", "background", "muted-foreground", "primary", "mark-square", "orange", "on-orange", "band", "line", "red", "yellow", "green", "teal", "blue", "purple", "pink"] as const

export function paint(color: LogoColor) {
  if (color === "current") return "currentColor"
  if (color === "none") return "transparent"
  return (logoColors as readonly string[]).includes(color) ? `var(--${color})` : color
}

export function wearsMaterial(look: LogoLook, part: "mark" | "plate") {
  return look.material !== "none" && (look.materialOn === "both" || look.materialOn === part)
}

/** Tile or plate paint: `face` as plain color, or over the material image (`src`, a shader poster) when the look puts one here.
 * The face covers the material by 1 - materialFill; the border is the bare material. */
export function surfaceStyle(look: LogoLook, face: LogoColor, part: "mark" | "plate", src: string | undefined): Record<string, string> {
  if (!src || !wearsMaterial(look, part)) return { background: paint(face) }
  const veil = `color-mix(in oklab, ${paint(face)} ${pct(1 - look.materialFill)}, transparent)`
  return {
    backgroundImage: `linear-gradient(${veil}, ${veil}), url(${JSON.stringify(src)})`,
    backgroundOrigin: "padding-box, border-box",
    backgroundClip: "padding-box, border-box",
    backgroundSize: part === "mark" ? `auto, auto ${f(look.materialZoom * 100)}%` : `auto, ${f(look.materialZoom * 100)}% auto`,
    backgroundPosition: `0 0, ${f(look.materialX)}% ${f(look.materialY)}%`,
    backgroundRepeat: "no-repeat",
    backgroundColor: "transparent",
    border: `${f(look.materialEdge)}em solid transparent`,
  }
}

const f = (x: number) => Number(x.toFixed(3))
const pct = (x: number) => `${f(Math.min(1, Math.max(0, x)) * 100)}%`
const sec = (x: number) => `${f(x)}s`

const ingotScrimByMaterial: Record<string, number> = {
  "copper-sweep": 0.391,
  "brushed-alloy": 0.237,
  "oxide-bloom": 0.23,
  "carbon-twill": 0.195,
}

export function ingotScrim(material: string): { center: number; edge: number } {
  const center = ingotScrimByMaterial[material] ?? 0.34
  return { center: f(center), edge: f(center * 0.38) }
}

/**
 * Each initiative metal as one flat color: the average of the part of its poster
 * an ingot shows. Marks at 24px and under wear it instead of the texture (BRAND.md).
 */
const ingotToneByMaterial: Record<string, string> = {
  // brand-check-ignore-next-line colors
  "copper-sweep": "rgb(185 112 66)",
  // brand-check-ignore-next-line colors
  "brushed-alloy": "rgb(53 53 51)",
  // brand-check-ignore-next-line colors
  "oxide-bloom": "rgb(132 80 48)",
  // brand-check-ignore-next-line colors
  "carbon-twill": "rgb(23 23 23)",
}

/** The size at and under which an ingot drops its texture for the metal's flat tone. */
export const INGOT_FLAT_MAX = 24

/** A material's flat tone, for marks too small to show its texture. */
// brand-check-ignore-next-line colors
export const ingotTone = (material: string): string => ingotToneByMaterial[material] ?? "rgb(64 64 64)"

/**
 * The stamped-ingot look for a mark: the material under a radial scrim with a milled rim.
 * At `INGOT_FLAT_MAX` (24px) and under the texture becomes the metal's flat tone, so a
 * small mark loads no image; `src` is only read above that size.
 */
export function ingotStyle(material: string, src: string | undefined, size = 20): Record<string, string> {
  const { center, edge } = ingotScrim(material)
  const scrim = `radial-gradient(circle at 50% 50%, rgb(0 0 0 / ${center}) 8%, rgb(0 0 0 / ${edge}) 100%)`
  const flat = size <= INGOT_FLAT_MAX || !src
  const styles: Record<string, string> = flat
    ? {
        backgroundImage: scrim,
        backgroundColor: ingotTone(material),
      }
    : {
        backgroundImage: `${scrim}, url(${JSON.stringify(src)})`,
        backgroundSize: "100% 100%, auto 182%",
        backgroundPosition: "0 0, 0% 0%",
        backgroundRepeat: "no-repeat",
        // brand-check-ignore-next-line colors
        backgroundColor: "rgb(10 10 10)",
      }
  // brand-check-ignore-next-line colors
  styles.color = "rgb(250 250 250)"
  styles.boxShadow = "inset 1px 1px 0 rgb(255 255 255 / 0.26), inset -1px -1px 0 rgb(0 0 0 / 0.42)"
  if (size > 20) {
    styles.textShadow = "0 0.012em 0.045em rgb(0 0 0 / 0.55)"
  }
  return styles
}

/** CSS variables for the logo root and the keyframes they name; for "type", one keyframes name per letter (`letters` is the letter count). */
export function logoMotion(look: LogoLook, letters: number) {
  const vars: Record<string, string> = {
    "--logo-delay": sec(look.delay),
    "--logo-count": look.once ? "1" : "infinite",
  }
  const css: string[] = []
  const keyframes = (kind: string, body: string) => {
    const name = `logo-${kind}-${hash(body).toString(36)}`
    css.push(`@keyframes ${name}{${body}}`)
    return name
  }
  const cycle = (seconds: number, rest: number) => ({ time: sec(seconds + rest), a: seconds / (seconds + rest) })

  if (look.squareMove !== "still" && look.shape !== "none") {
    const { time, a } = cycle(look.squareSeconds, look.squareRest)
    const x = look.squareAmount
    const body = {
      pulse: `0%,${pct(a)},100%{scale:1}${pct(a / 2)}{scale:${f(1 + 0.6 * x)}}`,
      fade: `0%,${pct(a)},100%{opacity:1}${pct(a / 2)}{opacity:${f(1 - 0.85 * x)}}`,
      // They grow by moving their edges, not by scaling, so the line stays thin.
      ripple: `0%{inset:0;opacity:0.9}${pct(a)},100%{inset:calc(var(--logo-square-size) * ${f(-2 * x)});opacity:0}`,
      blink: `0%{opacity:1}${pct(a / 2)}{opacity:0}${pct(a)},100%{opacity:1}`,
      spin: `0%{rotate:var(--logo-turn,0deg)}${pct(a)},100%{rotate:calc(var(--logo-turn,0deg) + var(--logo-spin,90deg))}`,
      bounce: `0%,${pct(a * 0.7)},${pct(a)},100%{translate:0 0}${pct(a * 0.35)}{translate:0 ${f(-0.55 * x)}em}${pct(a * 0.85)}{translate:0 ${f(-0.12 * x)}em}`,
    }[look.squareMove]
    vars["--logo-square-move"] = keyframes("square", body)
    vars["--logo-square-time"] = time
  }

  let perLetter: string[] | undefined
  if (look.textMove !== "still") {
    const { time, a } = cycle(look.textSeconds, look.textRest)
    vars["--logo-text-time"] = time
    if (look.textMove === "shimmer") {
      vars["--logo-text-move"] = keyframes("shimmer", `0%{background-position:100% 0}${pct(a)},100%{background-position:0% 0}`)
      vars["--logo-shine"] = paint(look.shine)
      // The gradient is three names wide, so half the band is a sixth of the width asked for.
      vars["--logo-shine-half"] = `${f((look.shineWidth * 100) / 6)}%`
    } else if (look.textMove === "wave") {
      vars["--logo-text-move"] = keyframes("wave", `0%,${pct(a * 0.4)},100%{translate:0 0}${pct(a * 0.2)}{translate:0 ${f(-0.22 * look.textAmount)}em}`)
      vars["--logo-stagger"] = sec((look.textSeconds * 0.6) / Math.max(1, letters - 1))
    } else {
      // A letter not written yet takes no room (font-size 0), so the square follows the typing like a cursor.
      perLetter = Array.from({ length: letters }, (_, i) => {
        const at = pct((a * (i + 1)) / (letters + 1))
        return keyframes("type", look.once ? `0%{font-size:0}${at},100%{font-size:1em}` : `0%{font-size:0}${at},99.5%{font-size:1em}100%{font-size:0}`)
      })
    }
  }

  if (look.surfaceMove !== "still") {
    const { time, a } = cycle(look.surfaceSeconds, look.surfaceRest)
    vars["--logo-surface-time"] = time
    if (look.surfaceMove === "shimmer") {
      vars["--logo-surface-move"] = keyframes("sheen", `0%{background-position:100% 0}${pct(a)},100%{background-position:0% 0}`)
      vars["--logo-sheen"] = paint(look.sheen)
      vars["--logo-sheen-half"] = `${f(1 + 4 * look.surfaceAmount)}%`
    } else if (look.surfaceMove === "drift") {
      const reach = 40 * look.surfaceAmount
      const at = (x: number) => pct(Math.min(100, Math.max(0, x)) / 100)
      const rest = `${at(look.materialX)} ${at(look.materialY)}`
      const far = `${at(look.materialX + reach)} ${at(look.materialY + reach / 2)}`
      vars["--logo-surface-move"] = keyframes("drift", `0%,${pct(a)},100%{background-position:0 0,${rest}}${pct(a / 2)}{background-position:0 0,${far}}`)
    } else {
      vars["--logo-surface-move"] = keyframes("breathe", `0%,${pct(a)},100%{scale:1}${pct(a / 2)}{scale:${f(1 + 0.08 * look.surfaceAmount)}}`)
    }
  }

  return { vars, css: css.join(""), perLetter }
}
