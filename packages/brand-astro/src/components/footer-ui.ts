/** A footer's small mono label in oxide: column titles, the family row, eyebrows. */
export const footerLabel = "font-mono text-[11px] tracking-[0.14em] text-primary uppercase";

/** A footer's text link: an oxide underline on hover and focus, nothing moves. */
export const footerLink =
  "rounded-sm text-foreground underline decoration-transparent decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-150 outline-none hover:decoration-primary focus-visible:decoration-primary focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";

/** A footer link holding more than its words (a mark, a tag): the underline goes on footerLinkText so it never runs through them. */
export const footerLinkBox = "group rounded-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

/** The words inside a footerLinkBox: an oxide underline on the link's hover and focus. */
export const footerLinkText =
  "underline decoration-transparent decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-150 group-hover:decoration-primary group-focus-visible:decoration-primary motion-reduce:transition-none";

/** A small tag after a link, like New or v0.3. */
export const footerTag = "rounded-sm bg-primary/15 px-1.5 py-px font-mono text-[10px] leading-4 tracking-[0.08em] text-primary uppercase no-underline";
