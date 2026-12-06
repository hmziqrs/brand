export type FixtureRenderer = { push(html: string): void }

export type LineTabsItem = {
  value: string
  label: string
  count?: number
  content: (renderer: FixtureRenderer) => void
}

const lineTabs: LineTabsItem[] = [
  { value: "overview", label: "Overview", count: 3, content: (renderer) => { renderer.push("<p>Shipping notes for this release.</p>") } },
  { value: "activity", label: "Activity", content: (renderer) => { renderer.push("<p>Two people reviewed the draft today.</p>") } },
]

export const markupFunctions: Record<string, unknown> = { lineTabs }

export function markupFunction(name: string): unknown {
  const value = markupFunctions[name]
  if (value === undefined) throw new Error(`Unknown markup function ${name}.`)
  return value
}
