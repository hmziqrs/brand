import { blankComments, classLists } from "../classes.ts"
import { lineAt } from "../files.ts"
import type { Finding } from "../types.ts"

export const message = "mono or spaced-out uppercase label; use type.label or type.small (sentence case, no mono)"

const utilityOf = (token: string) => {
  const parts = token.split(":")
  return (parts.at(-1) as string).replace(/^!/, "").replace(/!$/, "")
}

const spacesOut = (utility: string) =>
  utility.startsWith("tracking-") &&
  !/^tracking-(?:tight|tighter|normal|\[-[^\]]*\]|\(-[^)]*\))$/.test(utility) &&
  !utility.startsWith("-tracking-")

export function isLabel(classes: string) {
  const utilities = classes.split(/\s+/).filter(Boolean).map(utilityOf)
  if (!utilities.includes("uppercase")) return false
  return utilities.some((u) => u === "font-mono" || spacesOut(u))
}

export const snippetOf = (classes: string) => {
  const text = classes.replace(/\s+/g, " ").trim()
  return text.length > 140 ? `${text.slice(0, 137)}...` : text
}

export function labels(file: string, source: string): Finding[] {
  const found: Finding[] = []
  const seen = new Set()
  const report = (at: number, classes: string) => {
    const line = lineAt(source, at)
    if (seen.has(line)) return
    seen.add(line)
    found.push({ rule: "labels", file, line, message, snippet: snippetOf(classes) })
  }

  for (const list of classLists(blankComments(file, source))) {
    if (isLabel(list.text)) report(list.at, list.text)
  }
  return found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0))
}
