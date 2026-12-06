import type { Finding } from "../types.ts"
const interaction = /(^|-)(hover|active|focus|focus-visible|focus-within|pressed)$/
const movement = /^-?(translate|scale|rotate)-/
const interactionPseudo = /:(hover|active|focus|focus-visible|focus-within)\b/i
const cssMovement = /transform\s*:\s*[^;}]*\b(?:translate|scale|rotate)/i

export const message = "moves on hover, press or focus; feedback is color only"

const tokens = (line: string): { utility: string; variants: string[] }[] =>
  line
    .split(/[\s"'`{}(),]+/)
    .map((token) => token.split(":"))
    .filter((parts) => parts.length >= 2)
    .map((parts) => ({ utility: parts.at(-1) as string, variants: parts.slice(0, -1) }))

function utilities(file: string, source: string): Finding[] {
  const found: Finding[] = []
  source.split("\n").forEach((line, i) => {
    for (const { utility, variants } of tokens(line)) {
      if (movement.test(utility) && variants.some((v) => interaction.test(v))) {
        found.push({ rule: "motion", file, line: i + 1, message, snippet: utility })
      }
    }
  })
  return found
}

function css(file: string, source: string): Finding[] {
  if (/\.tsx?$/.test(file)) return []
  const regions: [number, number][] = file.endsWith(".css")
    ? [[0, source.length]]
    : [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m): [number, number] => [
        (m.index ?? 0) + m[0].indexOf(m[1] ?? ""),
        (m.index ?? 0) + m[0].length,
      ])
  const found: Finding[] = []
  for (const [start, end] of regions) {
    const text = source.slice(start, end)
    for (const rule of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!interactionPseudo.test(rule[1] ?? "")) continue
      const move = (rule[2] ?? "").match(cssMovement)
      if (!move) continue
      const at = start + (rule.index ?? 0) + rule[0].indexOf(move[0])
      found.push({ rule: "motion", file, line: source.slice(0, at).split("\n").length, message, snippet: move[0] })
    }
  }
  return found
}

export const motion = (file: string, source: string): Finding[] => [...utilities(file, source), ...css(file, source)]
