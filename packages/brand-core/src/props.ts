import type { Author } from "./vocabulary";

export type BylineProps = {
  /** Default the site config's author. */
  author?: Author;
  /** The words over the name; default the site's `strings.post.writtenBy` ("Written by"). */
  label?: string;
  /** Show the author's socials. */
  socials?: boolean;
  /** @deprecated Use `author`. */
  name?: string;
  /** @deprecated Use `author.symbol`. */
  symbol?: string;
  /** @deprecated Use `author.socials`. */
  links?: readonly { label: string; href: string }[];
};
