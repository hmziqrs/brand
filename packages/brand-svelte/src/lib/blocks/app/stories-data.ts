import type { Workspace, UserMenuItem } from "./account/types.js";

export const storyWorkspaces: Workspace[] = [
  { id: "ws_paperplane", name: "Paperplane", symbol: "Pp", href: "/app/overview" },
  { id: "ws_northwind", name: "Northwind", symbol: "Nw", href: "/app/overview" },
  { id: "ws_side", name: "Side project", symbol: "Sp", href: "/app/overview" },
];

export const storyUser = {
  name: "Maya Fernandes",
  email: "maya@paperplane.app",
};

export const storyUserItems: UserMenuItem[] = [
  { label: "Settings", href: "/app/settings/profile" },
  { label: "Billing", href: "/app/settings/billing" },
];
