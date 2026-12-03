// The brand rules on built pages, via @hmziq/brand-check when the site has it.
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolveFrom } from "./paths.js";

/**
 * @param {{ dir: URL; root: string; level: "warn" | "error"; logger: import("astro").AstroIntegrationLogger }} input
 */
export async function checkBuiltHtml({ dir, root, level, logger }) {
  const entry = resolveFrom("@hmziq/brand-check", root);
  if (!entry) {
    logger.info("@hmziq/brand-check is not installed, so built pages were not checked against the brand rules.");
    return;
  }
  /** @type {{ checkHtml(dir: string, options?: { rules?: readonly string[]; cwd?: string }): Promise<{ rule: string; file: string; line?: number; message: string; snippet: string; slot?: string }[]> }} */
  const brandCheck = await import(pathToFileURL(entry).href);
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
