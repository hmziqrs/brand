// Nothing moves when you hover, press or focus it; only colors change.
// Flags translate/scale/rotate utilities under hover, active, focus or pressed variants,
// and CSS `transform` with translate/scale/rotate inside an interaction rule (.css files and <style> blocks).

const interaction = /(^|-)(hover|active|focus|focus-visible|focus-within|pressed)$/
const movement = /^-?(translate|scale|rotate)-/
const interactionPseudo = /:(hover|active|focus|focus-visible|focus-within)\b/i
const cssMovement = /transform\s*:\s*[^;}]*\b(?:translate|scale|rotate)/i

export const message = "moves on hover, press or focus; feedback is color only"

/**
 * @param {string} line
 * @returns {{ utility: string; variants: string[] }[]}
 */
const tokens = (line) =>
  line
    .split(/[\s"'`{}(),]+/)
    .map((token) => token.split(":"))
    .filter((parts) => parts.length >= 2)
    .map((parts) => ({ utility: /** @type {string} */ (parts.at(-1)), variants: parts.slice(0, -1) }))

/**
 * @param {string} file
 * @param {string} source
 * @returns {import("../types.js").Finding[]}
 */
function utilities(file, source) {
  /** @type {import("../types.js").Finding[]} */
  const found = []
  source.split("\n").forEach((line, i) => {
    for (const { utility, variants } of tokens(line)) {
      if (movement.test(utility) && variants.some((v) => interaction.test(v))) {
        found.push({ rule: "motion", file, line: i + 1, message, snippet: utility })
      }
    }
  })
  return found
}

/**
 * Innermost `selector { body }` pairs, so rules nested in @media still count.
 * @param {string} file
 * @param {string} source
 * @returns {import("../types.js").Finding[]}
 */
function css(file, source) {
  if (/\.tsx?$/.test(file)) return []
  /** @type {[number, number][]} */
  const regions = file.endsWith(".css")
    ? [[0, source.length]]
    : [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => [
        (m.index ?? 0) + m[0].indexOf(m[1]),
        (m.index ?? 0) + m[0].length,
      ])
  /** @type {import("../types.js").Finding[]} */
  const found = []
  for (const [start, end] of regions) {
    const text = source.slice(start, end)
    for (const rule of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!interactionPseudo.test(rule[1])) continue
      const move = rule[2].match(cssMovement)
      if (!move) continue
      const at = start + (rule.index ?? 0) + rule[0].indexOf(move[0])
      found.push({ rule: "motion", file, line: source.slice(0, at).split("\n").length, message, snippet: move[0] })
    }
  }
  return found
}

/**
 * @param {string} file
 * @param {string} source
 * @returns {import("../types.js").Finding[]}
 */
export const motion = (file, source) => [...utilities(file, source), ...css(file, source)]
