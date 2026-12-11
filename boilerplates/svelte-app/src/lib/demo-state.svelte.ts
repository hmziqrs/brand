export const demoStates = ["normal", "pending", "empty", "error", "denied", "offline", "limit"] as const;

export type DemoState = (typeof demoStates)[number];

export function readDemoState(value: string | null | undefined): DemoState {
  return (demoStates as readonly string[]).includes(value ?? "") ? (value as DemoState) : "normal";
}
