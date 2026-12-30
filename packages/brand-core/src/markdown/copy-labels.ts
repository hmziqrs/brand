import ar from "../../messages/common/ar.json";
import en from "../../messages/common/en.json";
import zh from "../../messages/common/zh.json";
import { kitWord } from "../i18n/words.ts";

export type CopyLabels = { copy: string; copied: string };

export type MarkdownFile = { path?: string; filename?: string; cwd?: string };

const messages: Readonly<Record<string, typeof en>> = { en, ar, zh };

export function copyLabels(locale: string): CopyLabels {
  const words = (Object.hasOwn(messages, locale) ? messages[locale] : undefined) ?? en;
  return { copy: kitWord("copyCode", locale), copied: words.brandkit_common_copied };
}

const slashed = (path: string) => path.replaceAll("\\", "/");

export function fileLocale(file: MarkdownFile | undefined, locales: readonly string[]): string | undefined {
  const known = (value: string) => locales.find((locale) => locale.toLowerCase() === value.toLowerCase());
  const path = slashed(file?.filename ?? file?.path ?? "");
  const root = file?.cwd ? `${slashed(file.cwd)}/` : "";
  const folders = (root && path.startsWith(root) ? path.slice(root.length) : path).split("/");
  const name = (folders.pop() ?? "").split(".");
  const suffix = name.length > 2 ? known(name.at(-2) ?? "") : undefined;
  return suffix ?? folders.map(known).findLast((locale) => locale !== undefined);
}
