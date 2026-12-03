/**
 * Dates as words, written by hand rather than via Intl so every runtime and
 * every build prints the same words. Read in UTC, so a date never shifts a
 * day with the build machine's time zone.
 */

import type { DateInput } from "./vocabulary"

export type { DateInput }

/** How a month is written: "May" / "Sep" or "May" / "September". */
export type MonthStyle = "short" | "long"

const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const ISO_DAY = /^(\d{4})-(\d{1,2})-(\d{1,2})$/
/** A month with no day: "2026-05", "2026-05-XX". */
const ISO_MONTH = /^(\d{4})-(\d{1,2})(?:-X+)?$/i
/** A full timestamp: "2026-05-10T12:00:00Z". */
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T/

type Parts = { y: number; m: number; d?: number }

function parts(input: DateInput): Parts | undefined {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return undefined
    return { y: input.getUTCFullYear(), m: input.getUTCMonth() + 1, d: input.getUTCDate() }
  }
  const s = input.trim()
  const day = ISO_DAY.exec(s)
  if (day) {
    const [y, m, d] = [Number(day[1]), Number(day[2]), Number(day[3])]
    return m >= 1 && m <= 12 && d >= 1 && d <= 31 ? { y, m, d } : undefined
  }
  const month = ISO_MONTH.exec(s)
  if (month) {
    const [y, m] = [Number(month[1]), Number(month[2])]
    return m >= 1 && m <= 12 ? { y, m } : undefined
  }
  if (ISO_TIME.test(s)) return parts(new Date(s))
  return undefined
}

const pad = (n: number) => String(n).padStart(2, "0")

/**
 * A date as words: "May 10, 2026" (or "May 2026" for a month with no day).
 * `month: "long"` writes the month out in full. Strings that are not ISO dates
 * come back as written, so "Spring 2026" stays "Spring 2026".
 */
export function formatDate(input: DateInput, { month = "short" }: { month?: MonthStyle } = {}): string {
  const p = parts(input)
  if (!p) return input instanceof Date ? "" : input
  const name = (month === "long" ? LONG : SHORT)[p.m - 1]
  return p.d === undefined ? `${name} ${p.y}` : `${name} ${p.d}, ${p.y}`
}

/** The date for `<time datetime>`: "2026-05-10", or "2026-05" for a month with no day. Strings that are not ISO dates come back as written. */
export function isoDate(input: DateInput): string {
  const p = parts(input)
  if (!p) return input instanceof Date ? "" : input
  return p.d === undefined ? `${p.y}-${pad(p.m)}` : `${p.y}-${pad(p.m)}-${pad(p.d)}`
}
