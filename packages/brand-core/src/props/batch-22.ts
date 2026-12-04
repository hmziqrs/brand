import type { FooterColumn, Social } from "../vocabulary";

export type ButtonLinkProps = {
  href: string;
};

export type ContainerProps = {
  /** "wide" lines up with the header and footer; "narrow" is the reading measure. Wins over `size`. */
  width?: "narrow" | "default" | "wide";
  /** Same as `width`. */
  size?: "narrow" | "default" | "wide";
};

export type CopyButtonProps = {
  text: string;
  /** Show words next to the icon ("Copy", "Copy link"). Without it, an icon button with a tooltip. */
  label?: string;
  /** The icon button's word. Default: the site's `strings.code.copy`. */
  copy?: string;
  /** The word after a copy. Default: the site's `strings.code.copied`. */
  copied?: string;
};

export type DotFooterProps = {
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  status?: string;
  /** Social links: core `Social`s (`{ platform, href }`), or `{ label, href }` with the platform read from the label or the URL. */
  socials?: readonly (Social | { label: string; href: string })[];
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
};

export type ErrorStateProps = {
  kind?: "failed" | "offline" | "denied" | "not-found";
  title?: string;
  description?: string;
  /** With no JavaScript, "Try again" is a link: the same URL, asked for again. */
  retryHref?: string;
  /** Adds a "Try again" button the page drives; it bubbles a `retry` event from the root. */
  retry?: boolean;
  retrying?: boolean;
  details?: string;
  /** `page`, `section`, or `compact` (a slot in a card). */
  size?: "page" | "section" | "compact";
};

export type GlyphFooterProps = {
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  eyebrow?: string;
  hint?: string;
  /** Social links: core `Social`s (`{ platform, href }`), or `{ label, href }` with the platform read from the label or the URL. */
  socials?: readonly (Social | { label: string; href: string })[];
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
};

export type HatchFooterProps = {
  /** Lowercase letters, digits, - . > _ and ■. */
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  contact?: { label: string; href: string };
  /** Social links: core `Social`s (`{ platform, href }`), or `{ label, href }` with the platform read from the label or the URL. */
  socials?: readonly (Social | { label: string; href: string })[];
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
};

export type HeatFooterProps = {
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  command?: string;
  status?: { label: string; href: string };
  /** Social links: core `Social`s (`{ platform, href }`), or `{ label, href }` with the platform read from the label or the URL. */
  socials?: readonly (Social | { label: string; href: string })[];
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
  aside?: string;
};
