import { type } from "@hmziq/brand-core/recipes";

/** A footer's group name, sentence case: column titles, the family row, eyebrows. */
export const footerLabel: string = type.label;

export const footerLink =
	"rounded-control text-foreground underline decoration-transparent decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-150 outline-none hover:decoration-primary focus-visible:decoration-primary focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";

/** With a mark or tag inside, use `footerLinkText` for the underline so it skips them. */
export const footerLinkBox = "group rounded-control text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

/** Words inside a `footerLinkBox`; underline follows its group hover and focus. */
export const footerLinkText =
	"underline decoration-transparent decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-150 group-hover:decoration-primary group-focus-visible:decoration-primary motion-reduce:transition-none";

/** A small tag after a link, like New or v0.3. Footer columns render `<Tag tone="orange">`; this stays for custom footers. */
export const footerTag = "inline-flex h-5 items-center rounded-control bg-primary/15 px-2 py-0 text-xs font-medium text-primary no-underline";

/** The kit's credit link in the legal line: the legal line's size and color, the foreground on hover and focus, nothing moves. */
export const footerCredit =
	"rounded-control text-muted-foreground underline decoration-transparent underline-offset-4 transition-colors duration-150 outline-none hover:text-foreground hover:decoration-current focus-visible:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";
