export const demoStates = ["normal", "pending", "empty", "error", "denied", "offline", "limit"] as const;

export type DemoState = (typeof demoStates)[number];

export function readDemoState(value: string | null | undefined): DemoState {
  return (demoStates as readonly string[]).includes(value ?? "") ? (value as DemoState) : "normal";
}

export type PageStatus = "pending" | "error" | "success";

export type PageErrorKind = "failed" | "offline" | "denied";

export function demoLoad(stateParam: string | null | undefined, { denied = false } = {}): {
  state: DemoState;
  status: PageStatus;
  kind: PageErrorKind;
} {
  const state = readDemoState(stateParam);
  if (state === "error" || state === "offline" || (state === "denied" && denied)) {
    return { state, status: "error", kind: state === "offline" ? "offline" : state === "denied" ? "denied" : "failed" };
  }
  return { state, status: state === "pending" ? "pending" : "success", kind: "failed" };
}

export const settingsTabs = [
  { label: "Profile", href: "/app/settings/profile" },
  { label: "Workspace", href: "/app/settings/workspace" },
  { label: "Notifications", href: "/app/settings/notifications" },
  { label: "Billing", href: "/app/settings/billing" },
];
