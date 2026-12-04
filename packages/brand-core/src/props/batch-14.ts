import type { TocItem } from "../vocabulary";
import type { LogoLook } from "../logo";

export type TocProps = {
  items: TocItem[];
  current?: string;
  /** 01, 02… in orange instead of the rings, for numbered documents. */
  numbered?: boolean;
};

export type UsageMeterProps = {
  label: string;
  used: number;
  /** null means no limit: just the count, no meter role. */
  limit: number | null;
  unit: string;
  /** For number formatting; fixed so the server and the browser agree. */
  locale?: string;
  resetsOn?: string;
  variant?: "bar" | "ring";
  /** The share (0–1) the warning color starts at. */
  warnAt?: number;
  limitMessage?: string;
};

export type VerifyEmailProps = {
  email: string;
  status?: "sent" | "verifying" | "verified" | "expired";
  pending?: boolean;
  /** Seconds. */
  resendAfter?: number;
  /** The code's length; default 6. */
  codeLength?: number;
  continueHref?: string;
};

export type VoxelFieldProps = {
  /** Pixels; half a column's width. */
  size?: number;
  /** Pixels. */
  reach?: number;
  /** Pixels. */
  lift?: number;
  quiet?: boolean;
};

export type WashGlowProps = {
  preset?: string;
  /** How much of the material shows at rest in light mode, 0–1. */
  base?: number;
  /** Same, in dark mode. */
  baseDark?: number;
  /** How much shows under the cursor, 0–1. */
  glow?: number;
  /** Pixels. */
  radius?: number;
};

export type WordmarkProps = {
  name: string;
  /** A look from the logo tweaker: colors, shapes and movement. Leave it out for the brand's own logo. */
  look?: Partial<LogoLook>;
  paused?: boolean;
};

export type WorkspaceSwitcherProps = {
  currentId: string;
  createHref?: string;
};

export type AppShellProps = {
  currentPath: string;
  layout?: "sidebar" | "top";
  /** The sidebar's remembered state, read from the sidebar cookie by the page. */
  open?: boolean;
};
