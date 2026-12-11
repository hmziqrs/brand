import { blankComments } from "../classes.ts"
import type { Finding } from "../types.ts"
const interaction = /(^|-)(hover|active|focus|focus-visible|focus-within|pressed)$/
const movement = /^-?(translate|scale|rotate)-/
const interactionPseudo = /:(hover|active|focus|focus-visible|focus-within)\b/i
const cssMovement = /transform\s*:\s*[^;}]*\b(?:translate|scale|rotate)/i
const cssStandalone = /(?:^|[;{\s])(?:translate|scale|rotate)\s*:[^;}]*/i
const cssWeight = /(?:^|[;{\s])font-weight\s*:[^;}]*/i
const weight = /^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/
const stateVariant = /^(?:dark|light|open|checked)$/
const dataVariant = /^(?:group-|peer-)?(?:data|aria)-/
const boxes = [
  /^(?:p|px|py|ps|pe|pt|pr|pb|pl|gap|gap-x|gap-y)-/,
  /^border(?:-[xytrblse])?(?:-\d+)?$/,
  /^text-(?:xs|sm|base|lg|xl|[2-9]xl|code|body|lede|section|headline|title|figure|display)$/,
  /^(?:leading|tracking)-/,
]

export const message = "moves on hover, press or focus; feedback is color only"
export const shiftMessage = "changes size on hover, press, focus or state; feedback is color only"
const cssShifts: [RegExp, string][] = [
  [cssMovement, message],
  [cssStandalone, message],
  [cssWeight, shiftMessage],
]

const tokens = (line: string): { token: string; utility: string; variants: string[] }[] =>
  line
    .split(/[\s"'`{}(),]+/)
    .map((token) => ({ token, parts: token.split(":") }))
    .filter(({ parts }) => parts.length >= 2)
    .map(({ token, parts }) => ({ token, utility: parts.at(-1) as string, variants: parts.slice(0, -1).map((v) => v.replace(/\/.*/, "")) }))

function utilities(file: string, source: string): Finding[] {
  const found: Finding[] = []
  source.split("\n").forEach((line, i) => {
    for (const { token, utility, variants } of tokens(line)) {
      const bare = utility.replace(/^!/, "").replace(/!$/, "")
      const interactive = variants.some((v) => interaction.test(v))
      const stateful = variants.some((v) => interactive || stateVariant.test(v) || dataVariant.test(v))
      if (movement.test(utility) && interactive) {
        found.push({ rule: "motion", file, line: i + 1, message, snippet: utility })
      }
      if ((weight.test(bare) && stateful) || (boxes.some((re) => re.test(bare)) && interactive)) {
        found.push({ rule: "motion", file, line: i + 1, message: shiftMessage, snippet: token })
      }
    }
  })
  return found
}

function cssHits(file: string, source: string, start: number, rule: RegExpMatchArray): Finding[] {
  return cssShifts.flatMap(([pattern, msg]) => {
    const hit = (rule[2] ?? "").match(pattern)
    if (!hit) return []
    const at = start + (rule.index ?? 0) + rule[0].indexOf(hit[0])
    return [{ rule: "motion" as const, file, line: source.slice(0, at).split("\n").length, message: msg, snippet: hit[0] }]
  })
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
      found.push(...cssHits(file, source, start, rule))
    }
  }
  return found
}

export const motion = (file: string, source: string): Finding[] => {
  const clean = blankComments(file, source)
  return [...utilities(file, clean), ...css(file, clean)]
}
