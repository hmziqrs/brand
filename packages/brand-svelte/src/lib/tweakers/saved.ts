const SAVED = "brand:tweaks-saved";

export function mergeSaved<T extends object>(start: T, saved: unknown): T {
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return start;
  return { ...start, ...Object.fromEntries(Object.entries(saved).filter(([k]) => k in start)) };
}

export function loadSaved<T extends object>(key: string, start: T): T {
  try {
    return mergeSaved(start, JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    return start;
  }
}

export function save(key: string, value: unknown) {
  try {
    const json = JSON.stringify(value);
    if (localStorage.getItem(key) === json) return;
    localStorage.setItem(key, json);
    window.dispatchEvent(new CustomEvent(SAVED, { detail: { key, json } }));
  } catch {}
}

export function onSaved(key: string, apply: (value: unknown) => void): () => void {
  const take = (json: string | null | undefined) => {
    if (typeof json !== "string") return;
    try {
      apply(JSON.parse(json));
    } catch {}
  };
  const here = (event: Event) => {
    const detail = (event as CustomEvent<{ key: string; json: string }>).detail;
    if (detail?.key === key) take(detail.json);
  };
  const elsewhere = (event: StorageEvent) => {
    if (event.key === key) take(event.newValue);
  };
  window.addEventListener(SAVED, here);
  window.addEventListener("storage", elsewhere);
  return () => {
    window.removeEventListener(SAVED, here);
    window.removeEventListener("storage", elsewhere);
  };
}

export function within(value: unknown, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined;
}
