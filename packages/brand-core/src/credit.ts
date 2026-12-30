export const KIT_NAME = "hmziq brand kit";

export const KIT_URL = "https://github.com/hmziqrs/brand";

export const CREDIT_LABEL = `Built with the ${KIT_NAME}`;

export const CREDIT_REQUIRED_WORD = "hmziq";

export type CreditInput = boolean | { label?: string };

export type Credit = { label: string; href: string } | false;

export function resolveCredit(input: CreditInput | undefined): Credit {
  if (input === false) return false;
  const label = typeof input === "object" && input.label?.trim() ? input.label.trim() : CREDIT_LABEL;
  if (!label.toLowerCase().includes(CREDIT_REQUIRED_WORD)) {
    throw new Error(
      `credit.label "${label}" has to name the kit (keep "${CREDIT_REQUIRED_WORD}" in it), as the kit's license asks. credit: false is only for holders of a paid license.`,
    );
  }
  return { label, href: KIT_URL };
}

const CREDIT_TRANSLATIONS: Readonly<Record<string, string>> = {
  ar: "مبني باستخدام hmziq brand kit",
  zh: "使用 hmziq brand kit 构建",
};

export function localizedCreditLabel(credit: { label: string }, locale: string | undefined): string {
  if (credit.label !== CREDIT_LABEL || !locale || !Object.hasOwn(CREDIT_TRANSLATIONS, locale)) return credit.label;
  return CREDIT_TRANSLATIONS[locale] ?? credit.label;
}
