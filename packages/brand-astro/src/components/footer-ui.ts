import { focusRing, type } from "@hmziq/brand-core/recipes";
import { platformOf } from "@hmziq/brand-core/social";
import type { Social } from "@hmziq/brand-core/vocabulary";

export const footerLabel = type.label;

export const footerLink = `rounded-control text-foreground underline decoration-transparent decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-150 hover:decoration-primary focus-visible:decoration-primary motion-reduce:transition-none ${focusRing}`;

export const footerLinkBox = `group rounded-control text-foreground ${focusRing}`;

export const footerLinkText =
  "underline decoration-transparent decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-150 group-hover:decoration-primary group-focus-visible:decoration-primary motion-reduce:transition-none";

export const footerCredit = `rounded-control text-muted-foreground underline decoration-transparent underline-offset-4 transition-colors duration-150 hover:text-foreground hover:decoration-current focus-visible:text-foreground motion-reduce:transition-none ${focusRing}`;

/** @deprecated */
export const footerTag = "inline-flex h-5 items-center rounded-pill bg-orange/10 px-2 text-xs font-medium text-orange no-underline dark:bg-orange/20";

export type FooterSocial = Social | { label: string; href: string };

export const toSocials = (list: readonly FooterSocial[]): Social[] =>
  list.map((s) => ("platform" in s ? s : { platform: platformOf(s.label) ?? platformOf(s.href) ?? "link", href: s.href, label: s.label }));
