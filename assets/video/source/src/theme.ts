import { color, readTheme, toHex } from "@hmziqrs/brand-core/color"
import type { RingPalette } from "@hmziqrs/brand-core/motion/frame"
import themeCss from "@hmziqrs/brand-core/theme.css"

const theme = readTheme(themeCss)
const tokens = theme.dark

export const palette: RingPalette = {
  primary: color(tokens, "primary"),
  line: color(tokens, "line"),
  foreground: color(tokens, "foreground"),
}

export const paint = {
  background: toHex(color(tokens, "background").rgb),
  foreground: toHex(color(tokens, "foreground").rgb),
  muted: toHex(color(tokens, "muted-foreground").rgb),
  primary: toHex(color(tokens, "primary").rgb),
} as const
