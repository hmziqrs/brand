import type { CheckResult } from "./doctor-site.ts";

const REGISTRY = "https://registry.npmjs.org";
const TIMEOUT_MS = 4000;

const numbers = (version: string): number[] =>
  (version.split("-")[0] ?? "").split(".").map((part) => Number.parseInt(part, 10) || 0);

export function isBehind(installed: string, latest: string): boolean {
  const own = numbers(installed);
  const newest = numbers(latest);
  const at = newest.findIndex((part, index) => part !== (own[index] ?? 0));
  return at !== -1 && (own[at] ?? 0) < (newest[at] ?? 0);
}

export async function latestVersion(name: string): Promise<string> {
  const registry = (process.env.npm_config_registry ?? REGISTRY).replace(/\/+$/, "");
  const response = await fetch(`${registry}/${name.replace("/", "%2f")}/latest`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body: unknown = await response.json();
  if (typeof body !== "object" || body === null || !("version" in body) || typeof body.version !== "string")
    throw new Error("no version in the answer");
  return body.version;
}

export async function checkLatest(installed: ReadonlyMap<string, string>): Promise<CheckResult | undefined> {
  const name = [...installed.keys()][0];
  if (name === undefined) return undefined;
  let latest: string;
  try {
    latest = await latestVersion(name);
  } catch (error) {
    return {
      id: "latest",
      status: "warn",
      detail: `could not ask npm for the latest version: ${error instanceof Error ? error.message : String(error)}`,
      fix: "check the network and run doctor again",
    };
  }
  const behind = [...installed].filter(([, version]) => isBehind(version, latest));
  if (behind.length === 0) return { id: "latest", status: "ok", detail: `${latest} is the latest version` };
  return {
    id: "latest",
    status: "warn",
    detail: `${behind.map(([pkg, version]) => `${pkg}@${version}`).join(", ")} behind ${latest}`,
    fix: `set every @hmziqrs/brand-* package to ${latest} and read the changelog's Migrate notes`,
  };
}
