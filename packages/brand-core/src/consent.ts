/**
 * Cookie and tracking consent, framework-free: what the visitor chose, kept
 * in localStorage as JSON (`{"analytics":true}`), and a way to run a script
 * only once its kind is allowed. Every write dispatches `consent:change` on
 * window with the new choices as `detail`; other tabs follow via `storage`.
 */

/** The default storage key. */
export const CONSENT_KEY = "consent"

/** The event every write dispatches on window. */
export const CONSENT_EVENT = "consent:change"

/** Each kind the visitor was asked about, allowed or not. */
export type ConsentChoices = Readonly<Record<string, boolean>>

type ConsentWindow = Pick<Window, "addEventListener" | "removeEventListener" | "dispatchEvent"> & { localStorage?: Storage }

type ConsentDetail = { key: string; choices: ConsentChoices }

let writes = 0
const order = new WeakMap<object, number>()
const newest = new Map<string, { at: number; choices: ConsentChoices }>()

const win = (): ConsentWindow | undefined => (typeof window === "undefined" ? undefined : (window as ConsentWindow))

function parse(raw: string | null | undefined): ConsentChoices | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== "object" || Array.isArray(value)) return null
    const out: Record<string, boolean> = {}
    for (const [k, v] of Object.entries(value)) if (typeof v === "boolean") out[k] = v
    return out
  } catch {
    return null
  }
}

/** What the visitor chose, or null before they have chosen (or off the browser). */
export function readConsent(key: string = CONSENT_KEY): ConsentChoices | null {
  try {
    return parse(win()?.localStorage?.getItem(key))
  } catch {
    return null
  }
}

/** Saves the visitor's choices and dispatches `consent:change`. Storage failures (private mode) still dispatch. */
export function writeConsent(choices: ConsentChoices, key: string = CONSENT_KEY): void {
  const w = win()
  if (!w) return
  try {
    w.localStorage?.setItem(key, JSON.stringify(choices))
  } catch {
    // Storage can be full or blocked; the page still hears the choice.
  }
  const detail: ConsentDetail = { key, choices }
  const at = ++writes
  order.set(detail, at)
  newest.set(key, { at, choices })
  w.dispatchEvent(new CustomEvent<ConsentDetail>(CONSENT_EVENT, { detail }))
}

/**
 * Runs `run` once `kind` is allowed: now when it already is, else on the
 * first `consent:change` (or a change in another tab) that allows it.
 * Returns a function that stops waiting. `run` never runs twice.
 */
export function onConsent(kind: string, run: () => void, key: string = CONSENT_KEY): () => void {
  const w = win()
  if (!w) return () => {}
  if (readConsent(key)?.[kind] === true) {
    run()
    return () => {}
  }
  const check = () => {
    if (readConsent(key)?.[kind] !== true) return
    stop()
    run()
  }
  const onChange = (event: Event) => {
    const detail = (event as CustomEvent<Partial<ConsentDetail>>).detail
    if (detail?.key && detail.key !== key) return
    const at = detail ? order.get(detail) : undefined
    const latest = newest.get(key)
    if (at !== undefined && latest && latest.at > at) {
      if (latest.choices[kind] === true) {
        stop()
        run()
      }
      return
    }
    if (detail?.choices?.[kind] === true) {
      stop()
      run()
    } else check()
  }
  const onStorage = (event: Event) => {
    if ((event as StorageEvent).key === key) check()
  }
  const stop = () => {
    w.removeEventListener(CONSENT_EVENT, onChange)
    w.removeEventListener("storage", onStorage)
  }
  w.addEventListener(CONSENT_EVENT, onChange)
  w.addEventListener("storage", onStorage)
  return stop
}
