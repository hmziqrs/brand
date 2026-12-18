export type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string | null | undefined;
  reset: (target?: Element) => void;
  remove: (widget: string) => void;
};

type TurnstileWindow = Window & { turnstile?: TurnstileApi };

export function readTurnstileApi(): TurnstileApi | undefined {
  if (typeof window === "undefined") return undefined;
  const turnstile = (window as TurnstileWindow).turnstile;
  return typeof turnstile?.render === "function" ? turnstile : undefined;
}
