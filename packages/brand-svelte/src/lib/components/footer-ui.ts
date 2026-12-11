import { type } from "@hmziqrs/brand-core/recipes";

export const footerLabel: string = type.label;

export const footerLink =
  "rounded-control text-foreground underline decoration-transparent decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-150 outline-none hover:decoration-brand-ink focus-visible:decoration-brand-ink focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";

export const footerLinkBox =
  "group rounded-control text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export const footerLinkText =
  "underline decoration-transparent decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-150 group-hover:decoration-brand-ink group-focus-visible:decoration-brand-ink motion-reduce:transition-none";

export const footerTag =
  "inline-flex h-5 items-center rounded-control bg-primary/15 px-2 py-0 text-xs font-medium text-brand-ink no-underline";

export const footerCredit =
  "rounded-control text-muted-foreground underline decoration-transparent underline-offset-4 transition-colors duration-150 outline-none hover:text-foreground hover:decoration-current focus-visible:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";
