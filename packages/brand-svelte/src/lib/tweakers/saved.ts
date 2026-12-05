// Storage can be refused (private windows); the tweakers work without it.

const SAVED = "brand:tweaks-saved"

function migrated(key: string, legacy?: string) {
  const current = localStorage.getItem(key)
  if (current !== null || !legacy) return current
  const old = localStorage.getItem(legacy)
  if (old === null) return localStorage.getItem(key)
  localStorage.setItem(key, old)
  localStorage.removeItem(legacy)
  return old
}

/** `start` with the keys of `saved` that `start` also has. */
export function mergeSaved<T extends object>(start: T, saved: unknown): T {
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return start
  return { ...start, ...Object.fromEntries(Object.entries(saved).filter(([k]) => k in start)) }
}

export function loadSaved<T extends object>(key: string, start: T, legacy?: string): T {
  try {
    return mergeSaved(start, JSON.parse(migrated(key, legacy) ?? "null"))
  } catch {
    return start
  }
}

/** Stores `value` under `key` when it differs from what is stored, and tells other tweakers on the page. */
export function save(key: string, value: unknown) {
  try {
    const json = JSON.stringify(value)
    if (localStorage.getItem(key) === json) return
    localStorage.setItem(key, json)
    window.dispatchEvent(new CustomEvent(SAVED, { detail: { key, json } }))
  } catch {
  }
}

/** Calls `apply` with the parsed value each time a tweaker on this page or in another tab saves `key`. Returns the unsubscribe function. */
export function onSaved(key: string, apply: (value: unknown) => void): () => void {
  const take = (json: string | null | undefined) => {
    if (typeof json !== "string") return
    try {
      apply(JSON.parse(json))
    } catch {
    }
  }
  const here = (event: Event) => {
    const detail = (event as CustomEvent<{ key: string; json: string }>).detail
    if (detail?.key === key) take(detail.json)
  }
  const elsewhere = (event: StorageEvent) => {
    if (event.key === key) take(event.newValue)
  }
  window.addEventListener(SAVED, here)
  window.addEventListener("storage", elsewhere)
  return () => {
    window.removeEventListener(SAVED, here)
    window.removeEventListener("storage", elsewhere)
  }
}

/** Clamped to the slider's range; undefined when the value isn't a number. */
export function within(value: unknown, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined
}
