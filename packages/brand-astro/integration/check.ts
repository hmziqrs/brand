import { fileURLToPath } from "node:url";
import { importFrom } from "./load-site.ts";
import { resolveFrom } from "./paths.ts";
import type { AstroIntegrationLogger } from "astro";

interface BrandCheck {
  checkHtml(dir: string, options?: { rules?: readonly string[]; cwd?: string }): Promise<{ rule: string; file: string; line?: number; message: string; snippet: string; slot?: string }[]>;
}

export async function checkBuiltHtml({ dir, root, level, logger }: { dir: URL; root: string; level: "warn" | "error"; logger: AstroIntegrationLogger }) {
  const entry = resolveFrom("@hmziq/brand-check", root);
  if (!entry) {
    logger.info("@hmziq/brand-check is not installed, so built pages were not checked against the brand rules.");
    return;
  }
  const brandCheck = (await importFrom(entry, root)).module as BrandCheck;
  const out = fileURLToPath(dir);
  const findings = await brandCheck.checkHtml(out, { cwd: out });
  if (!findings.length) {
    logger.info("Built pages follow the brand rules.");
    return;
  }
  const lines = findings.map((f) => `  ${f.file.startsWith(out) ? f.file.slice(out.length) : f.file}${f.line ? `:${f.line}` : ""} [${f.rule}]${f.slot ? ` (${f.slot})` : ""} ${f.message}${f.snippet ? `: ${f.snippet}` : ""}`);
  const message = `${findings.length} brand rule ${findings.length === 1 ? "finding" : "findings"} in built pages:\n${lines.join("\n")}`;
  if (level === "error") throw new Error(message);
  logger.warn(message);
}
