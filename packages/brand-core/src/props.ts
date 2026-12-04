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
export type * from "./props/batch-01";
export type * from "./props/batch-02";
export type * from "./props/batch-03";
export type * from "./props/batch-04";
export type * from "./props/batch-05";
export type * from "./props/batch-06";
export type * from "./props/batch-07";
export type * from "./props/batch-08";
export type * from "./props/batch-09";
export type * from "./props/batch-10";
export type * from "./props/batch-11";
export type * from "./props/batch-12";
export type * from "./props/batch-13";
export type * from "./props/batch-14";
export type * from "./props/batch-15";
export type * from "./props/batch-16";
export type * from "./props/batch-17";
export type * from "./props/batch-18";
export type * from "./props/batch-19";
export type * from "./props/batch-20";
export type * from "./props/batch-21";
export type * from "./props/batch-22";
export type * from "./props/batch-23";
export type * from "./props/batch-24";
export type * from "./props/batch-25";
export type * from "./props/drift";
