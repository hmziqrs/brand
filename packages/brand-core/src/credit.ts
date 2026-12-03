/**
 * The kit's credit line. Under the kit's license, personal (non-commercial,
 * individual) use is free only with a visible credit that names the kit and
 * links to its repository. Personal use without the credit needs a paid
 * license, and any commercial use needs a paid license, credit or not.
 * SiteFooter (and every footer that ends a page) renders the credit in the
 * legal line when `credit` is on in the site config, which is the default.
 *
 * This module and the opt-in presets are the only places the kit names its
 * maker. The neutrality check (scripts/check-neutral.ts) allows exactly these.
 */

/** The kit's name, as the license asks a credit to name it. */
export const KIT_NAME = "hmziq brand kit"

/** Where the credit links: the kit's repository. */
export const KIT_URL = "https://github.com/hmziqrs/brand"

/** The credit's default words. */
export const CREDIT_LABEL = `Built with the ${KIT_NAME}`

/** The word a custom credit label has to keep so it still names the kit. */
export const CREDIT_REQUIRED_WORD = "hmziq"

/**
 * The site config's `credit`. `true` (the default) shows the standard line;
 * keep it on for free personal use. `{ label }` rewords it (the label must
 * still name the kit). `false` turns it off and is only for holders of a paid
 * license and the maker's own sites. Commercial use needs a paid license
 * whatever this is set to.
 */
export type CreditInput = boolean | { label?: string }

/** The resolved credit: the words and the link, or `false`. */
export type Credit = { label: string; href: string } | false

/** Resolves the config's `credit`. Throws when a custom label no longer names the kit. */
export function resolveCredit(input: CreditInput | undefined): Credit {
  if (input === false) return false
  const label = typeof input === "object" && input.label?.trim() ? input.label.trim() : CREDIT_LABEL
  if (!label.toLowerCase().includes(CREDIT_REQUIRED_WORD)) {
    throw new Error(
      `credit.label "${label}" has to name the kit (keep "${CREDIT_REQUIRED_WORD}" in it), as the kit's license asks. credit: false is only for holders of a paid license.`,
    )
  }
  return { label, href: KIT_URL }
}
