import type { FooterColumn } from "../vocabulary";

export type FooterColumnsProps = {
  columns: readonly FooterColumn[];
  /** Classes for every link, after the defaults: a text shadow over a busy stage. */
  linkClass?: string;
};

export type ForgotPasswordFormProps = {
  pending?: boolean;
  sentTo?: string;
  /** Seconds. */
  resendAfter?: number;
  links: { signIn: string };
};

export type FormActionsProps = {
  dirty: boolean;
  pending: boolean;
  /** Shows "Saved" for four seconds after a successful save. */
  saved?: boolean;
  error?: string;
  submitLabel?: string;
  /** The id of the form Save submits, when the footer sits outside it (RecordSheet). */
  form?: string;
};

export type GlassProps = {
  /** frost for text, smoke for long text over busy pictures, tint in the accent, clear for labels and controls only. */
  variant?: "frost" | "smoke" | "tint" | "clear";
  grain?: boolean;
  as?: "div" | "section" | "article" | "aside" | "nav" | "header" | "span" | "li";
};

export type GlassBandProps = {
  preset?: string;
  align?: "left" | "right";
  kicker?: string;
  title?: string;
  lede?: string;
  points?: string[];
};

export type HeatFieldProps = {
  /** Pixels. */
  cell?: number;
  /** Pixels. */
  lens?: number;
  /** 0–1. */
  lift?: number;
};
