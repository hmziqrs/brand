import { normalizeComment, tokenizeComments, unseenSince } from "../comments.ts"
import type { Comment, Finding, GateContext } from "../types.ts"

export const message = "comments are not allowed: say it with a name, a type or a check; history goes in the commit message"

const invariant = /^why:\s+\S/
const deprecated = /^@deprecated(?:\s+[\s\S]*\S)?$/

function exportFollows(source: string, from: number) {
  let i = from
  while (i < source.length && /\s/.test(source[i] ?? "")) i++
  return source.startsWith("export", i)
}

function allowed(comment: Comment, source: string, context: GateContext) {
  if (comment.kind === "shebang") return context.bin
  const text = normalizeComment(comment.text)
  if (comment.kind === "line" && invariant.test(text)) return true
  return comment.kind === "block" && comment.text.startsWith("/**") && deprecated.test(text) && exportFollows(source, comment.end)
}

export const clip = (text: string) => (text.length > 60 ? `${text.slice(0, 59)}…` : text)

export function comments(file: string, source: string, context: GateContext): Finding[] {
  const unseen = unseenSince(file, context.previous)
  const found: Finding[] = []
  for (const comment of tokenizeComments(file, source)) {
    if (allowed(comment, source, context)) continue
    const text = normalizeComment(comment.text)
    if (unseen(text)) found.push({ rule: "comments", file, line: comment.line, message, snippet: clip(text) })
  }
  return found
}
