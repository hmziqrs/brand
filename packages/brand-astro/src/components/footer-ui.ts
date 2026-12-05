// Class strings the footers share. Group names use the label recipe; a link's
// underline sits on its words only, so it never runs through a mark or a tag.
import { focusRing, type } from "@hmziq/brand-core/recipes";
import { platformOf } from "@hmziq/brand-core/social";
import type { Social } from "@hmziq/brand-core/vocabulary";

/** A footer group's name: "Product", "More sites". */
export const footerLabel = type.label;

export const footerLink = `rounded-control text-foreground underline decoration-transparent decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-150 hover:decoration-primary focus-visible:decoration-primary motion-reduce:transition-none ${focusRing}`;

/** A footer link holding more than its words (a mark, a tag): the underline goes on footerLinkText so it never runs through them. */
export const footerLinkBox = `group rounded-control text-foreground ${focusRing}`;

export const footerLinkText =
  "underline decoration-transparent decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-150 group-hover:decoration-primary group-focus-visible:decoration-primary motion-reduce:transition-none";

/** The kit's credit link after the legal line: the legal line's color and size, color-only feedback. */
export const footerCredit = `rounded-control text-muted-foreground underline decoration-transparent underline-offset-4 transition-colors duration-150 hover:text-foreground hover:decoration-current focus-visible:text-foreground motion-reduce:transition-none ${focusRing}`;

/**
 * @deprecated Render `<Tag tone="orange">` instead. Kept for one release: the same
 * soft orange tag, in sentence case.
 */
export const footerTag = "inline-flex h-5 items-center rounded-pill bg-orange/10 px-2 text-xs font-medium text-orange no-underline dark:bg-orange/20";

/** A footer's social link: a core `Social`, or the old `{ label, href }`, whose platform comes from the label or the URL. */
export type FooterSocial = Social | { label: string; href: string };

/** Footer socials as core `Social`s, for `<FooterSocials socials={...}>`. */
export const toSocials = (list: readonly FooterSocial[]): Social[] =>
  list.map((s) => ("platform" in s ? s : { platform: platformOf(s.label) ?? platformOf(s.href) ?? "link", href: s.href, label: s.label }));
