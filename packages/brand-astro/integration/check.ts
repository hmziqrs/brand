import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { importFrom } from "./load-site.ts";
import { resolveFrom } from "./paths.ts";
import type { AstroIntegrationLogger } from "astro";

interface BrandCheck {
  checkHtml(dir: string, options?: { rules?: readonly string[]; exempt?: readonly string[]; cwd?: string }): Promise<{ rule: string; file: string; line?: number; message: string; snippet: string; slot?: string }[]>;
}

export interface SiteCheckConfig {
  exempt: string[];
  warn: string[];
}

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
const field = (value: unknown, key: string): unknown => (value && typeof value === "object" && key in value ? (value as Record<string, unknown>)[key] : undefined);

export function siteCheckConfig(root: string): SiteCheckConfig {
  const file = join(root, "package.json");
  if (!existsSync(file)) return { exempt: [], warn: [] };
  const check = field(field(JSON.parse(readFileSync(file, "utf8")) as unknown, "brand"), "check");
  return { exempt: strings(field(check, "exempt")), warn: strings(field(check, "warn")) };
}

export async function checkBuiltHtml({ dir, root, level, logger }: { dir: URL; root: string; level: "warn" | "error"; logger: AstroIntegrationLogger }) {
  const entry = resolveFrom("@hmziq/brand-check", root);
  if (!entry) {
    logger.info("@hmziq/brand-check is not installed, so built pages were not checked against the brand rules.");
    return;
  }
  const brandCheck = (await importFrom(entry, root)).module as BrandCheck;
  const out = fileURLToPath(dir);
  const config = siteCheckConfig(root);
  const findings = await brandCheck.checkHtml(out, { exempt: config.exempt, cwd: root });
  if (!findings.length) {
    logger.info("Built pages follow the brand rules.");
    return;
  }
  const shown = (file: string) => relative(out, isAbsolute(file) ? file : join(root, file));
  const lines = findings.map((f) => `  ${shown(f.file)}${f.line ? `:${f.line}` : ""} [${f.rule}]${f.slot ? ` (${f.slot})` : ""} ${f.message}${f.snippet ? `: ${f.snippet}` : ""}`);
  const message = `${findings.length} brand rule ${findings.length === 1 ? "finding" : "findings"} in built pages:\n${lines.join("\n")}`;
  const fatal = level === "error" && findings.some((f) => !config.warn.includes(f.rule));
  if (fatal) throw new Error(message);
  logger.warn(message);
}
