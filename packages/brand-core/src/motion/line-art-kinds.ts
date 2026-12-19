export type PostArtKind = "laptop" | "request" | "modules" | "plan" | "queue" | "tools" | "pipeline" | "endpoints";

export type LineArtKind =
  | "lanes"
  | "rings"
  | "fan"
  | "bars"
  | "window"
  | "surfaces"
  | "phone"
  | "webview"
  | "native"
  | "edge"
  | "database"
  | "terminal"
  | PostArtKind;

export const postArtKinds: PostArtKind[] = [
  "laptop",
  "request",
  "modules",
  "plan",
  "queue",
  "tools",
  "pipeline",
  "endpoints",
];

export const lineArtKinds: LineArtKind[] = [
  "lanes",
  "rings",
  "fan",
  "bars",
  "window",
  "surfaces",
  "phone",
  "webview",
  "native",
  "edge",
  "database",
  "terminal",
  ...postArtKinds,
];
