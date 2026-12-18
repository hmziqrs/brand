export function isInteractive(el: Element | null | undefined): boolean {
  if (!el || !el.isConnected || el.closest("[inert],[hidden]")) return false;
  return el.getClientRects().length > 0;
}

export function claimHotkey(event: Event, el: Element | null | undefined): boolean {
  if (event.defaultPrevented || !isInteractive(el)) return false;
  event.preventDefault();
  return true;
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") !== null
  );
}

export function pageStep(
  current: number,
  range: { min: number; max: number; step: number; largeStep: number },
  direction: 1 | -1,
): number {
  const { min, max, step, largeStep } = range;
  const target = Math.min(max, Math.max(min, current + direction * largeStep));
  const size = step > 0 ? step : 1;
  const snapped = min + Math.round((target - min) / size) * size;
  return Number(Math.min(max, Math.max(min, snapped)).toFixed(10));
}

export function isIslandOwned(el: Element): boolean {
  const island = el.closest("astro-island");
  if (!island) return false;
  const slot = el.closest("astro-slot, astro-static-slot");
  return !(slot && island.contains(slot));
}
