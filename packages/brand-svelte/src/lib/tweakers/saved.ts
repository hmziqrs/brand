// Storage can be refused (private windows); the tweakers work without it.

export function loadSaved<T extends object>(key: string, start: T): T {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<T> | null
    return saved ? { ...start, ...Object.fromEntries(Object.entries(saved).filter(([k]) => k in start)) } : start
  } catch {
    return start
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
  }
}

/** Clamped to the slider's range; undefined when the value isn't a number. */
export function within(value: unknown, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined
}
