export type PageCleanup = (next?: Document) => void
export type PageSetup = () => PageCleanup | void

const PERSIST = "data-astro-transition-persist"

export function onPage(setup: PageSetup): () => void {
  if (typeof document === "undefined") return () => {}
  let active = false
  let cleanup: PageCleanup | void = undefined

  const start = (): void => {
    if (active) return
    active = true
    cleanup = setup()
  }
  const stop = (next?: Document): void => {
    if (!active) return
    active = false
    const done = cleanup
    cleanup = undefined
    if (typeof done === "function") done(next)
  }
  const beforeSwap = (event: Event): void => stop((event as Event & { newDocument?: Document }).newDocument)
  const onReady = (): void => start()

  document.addEventListener("astro:before-swap", beforeSwap)
  document.addEventListener("astro:after-swap", start)
  document.addEventListener("astro:page-load", start)
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", onReady, { once: true })
  else start()

  return () => {
    document.removeEventListener("astro:before-swap", beforeSwap)
    document.removeEventListener("astro:after-swap", start)
    document.removeEventListener("astro:page-load", start)
    document.removeEventListener("DOMContentLoaded", onReady)
    stop()
  }
}

function settle(run: () => void): void {
  try {
    run()
  } catch (error) {
    queueMicrotask(() => {
      throw error
    })
  }
}

function persists(el: Element, next: Document | undefined): boolean {
  if (!next) return false
  const holder = el.closest(`[${PERSIST}]`)
  if (!holder) return false
  const id = holder.getAttribute(PERSIST)
  const candidates = next.querySelectorAll(`[${PERSIST}]`)
  for (let i = 0; i < candidates.length; i++) {
    if (candidates[i].getAttribute(PERSIST) === id) return true
  }
  return false
}

export function mountEach<E extends Element = HTMLElement>(selector: string, mount: (el: E) => (() => void) | void): () => void {
  const mounted = new Map<Element, (() => void) | void>()

  const unmount = (el: Element): void => {
    const done = mounted.get(el)
    mounted.delete(el)
    if (typeof done === "function") settle(done)
  }

  const dispose = onPage(() => {
    const list = document.querySelectorAll<E>(selector)
    for (let i = 0; i < list.length; i++) {
      const el = list[i]
      if (!mounted.has(el)) settle(() => mounted.set(el, mount(el)))
    }
    return (next) => {
      for (const el of Array.from(mounted.keys())) {
        if (!persists(el, next)) unmount(el)
      }
    }
  })

  return () => {
    dispose()
    for (const el of Array.from(mounted.keys())) unmount(el)
  }
}
