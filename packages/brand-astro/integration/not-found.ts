import { existsSync, readdirSync, renameSync, rmdirSync } from "node:fs";
import { dirname, join } from "node:path";

export function addLocaleNotFoundPages(dir: string, locales: readonly string[]): string[] {
  return locales.filter((locale) => {
    const page = join(dir, locale, "404", "index.html");
    const target = join(dir, locale, "404.html");
    if (!existsSync(page) || existsSync(target)) return false;
    // why: Cloudflare's "404-page" handling serves the nearest 404.html, never a 404/index.html.
    renameSync(page, target);
    if (readdirSync(dirname(page)).length === 0) rmdirSync(dirname(page));
    return true;
  });
}
