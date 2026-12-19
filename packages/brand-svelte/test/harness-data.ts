import type { Workspace, UserMenuItem } from "$brand/blocks/app/account/types.js";

export const demoWorkspaces: Workspace[] = [
  { id: "ws_paperplane", name: "Paperplane", symbol: "Pp", href: "/app/overview" },
  { id: "ws_northwind", name: "Northwind", symbol: "Nw", href: "/app/overview" },
  { id: "ws_side", name: "Side project", symbol: "Sp", href: "/app/overview" },
];

export const demoUser = {
  name: "Maya Fernandes",
  email: "maya@paperplane.app",
};

export const demoUserItems: UserMenuItem[] = [
  { label: "Settings", href: "/app/settings/profile" },
  { label: "Billing", href: "/app/settings/billing" },
];
