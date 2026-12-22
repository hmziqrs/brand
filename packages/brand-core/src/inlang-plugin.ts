import messageFormat from "@inlang/plugin-message-format";
import { messageLocales } from "./i18n/locale.ts";

type ImportArgs = Parameters<NonNullable<typeof messageFormat.toBeImportedFiles>>[0];

async function toBeImportedFiles({ settings }: ImportArgs) {
  const wanted = settings.locales.flatMap((locale) => messageLocales(locale).map((source) => ({ locale, source })));
  const files = await Promise.all(
    wanted.map(async ({ locale, source }) => {
      const found = await messageFormat.toBeImportedFiles?.({ settings: { ...settings, locales: [source] } });
      return (found ?? []).map((file) => ({ ...file, locale }));
    }),
  );
  return files.flat();
}

export default { ...messageFormat, toBeImportedFiles };
