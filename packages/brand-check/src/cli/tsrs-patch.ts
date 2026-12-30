import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import type { CheckResult } from "./doctor-site.ts";
import { brandCheckRoot, foldersToGitRoot } from "./tools.ts";

const PATCHED = "tsrs@7.1.0";
const PATCH_FILE = `patches/${PATCHED}.patch`;

type Manifest = Record<string, unknown>;

const isRecord = (value: unknown): value is Manifest => typeof value === "object" && value !== null;

function manifestText(dir: string): string {
  const file = join(dir, "package.json");
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

function parsed(text: string): Manifest {
  try {
    const value: unknown = JSON.parse(text);
    return isRecord(value) ? value : {};
  } catch {
    return {};
  }
}

const sectionOf = (manifest: Manifest, key: string): Manifest => {
  const section = manifest[key];
  return isRecord(section) ? section : {};
};

export function installRoot(cwd: string): string {
  const folders = foldersToGitRoot(cwd);
  const locked = folders.find((dir) => ["bun.lock", "bun.lockb"].some((name) => existsSync(join(dir, name))));
  return locked ?? folders.findLast((dir) => "workspaces" in parsed(manifestText(dir))) ?? cwd;
}

function usesSvelteKit(cwd: string): boolean {
  const manifest = parsed(manifestText(cwd));
  return ["dependencies", "devDependencies"].some((key) => "@sveltejs/kit" in sectionOf(manifest, key));
}

export function needsTsrsPatch(cwd: string): boolean {
  const root = installRoot(cwd);
  const pinned = [cwd, root].some((dir) => manifestText(dir).includes(`"npm:${PATCHED}"`));
  if (!pinned || !usesSvelteKit(cwd)) return false;
  const file = sectionOf(parsed(manifestText(root)), "patchedDependencies")[PATCHED];
  return typeof file !== "string" || !existsSync(join(root, file));
}

function bundledPatch(): string | undefined {
  const own = brandCheckRoot(import.meta.url);
  return [join(own, "dist"), join(own, "../..")].map((dir) => join(dir, PATCH_FILE)).find((file) => existsSync(file));
}

export function withPatchEntry(text: string): string {
  if (sectionOf(parsed(text), "patchedDependencies")[PATCHED] !== undefined) return text;
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const indent = /\n([ \t]+)"/.exec(text)?.[1] ?? "  ";
  const entry = `${eol}${indent}${indent}"${PATCHED}": "${PATCH_FILE}"`;
  const close = `${eol}${indent}}`;
  const next = /"patchedDependencies"\s*:\s*\{/.test(text)
    ? text.replace(/("patchedDependencies"\s*:\s*\{)(\s*\})?/, (_, open: string, end?: string) =>
        end === undefined ? `${open}${entry},` : `${open}${entry}${close}`,
      )
    : text.replace(/\s*\}\s*$/, () => `,${eol}${indent}"patchedDependencies": {${entry}${close}${eol}}${eol}`);
  JSON.parse(next);
  return next;
}

export function addTsrsPatch(cwd: string): boolean {
  if (!needsTsrsPatch(cwd)) return false;
  const root = installRoot(cwd);
  const source = bundledPatch();
  if (source === undefined) throw new Error(`@hmziqrs/brand-check does not contain ${PATCH_FILE}. Install it again.`);
  const declared = sectionOf(parsed(manifestText(root)), "patchedDependencies")[PATCHED];
  const target = join(root, typeof declared === "string" ? declared : PATCH_FILE);
  const next = withPatchEntry(manifestText(root));
  mkdirSync(dirname(target), { recursive: true });
  cpSync(source, target);
  writeFileSync(join(root, "package.json"), next);
  console.log(
    `added ${relative(cwd, target)} and its patchedDependencies entry in ${relative(cwd, join(root, "package.json"))}`,
  );
  return true;
}

function forgetsPatches(dockerfile: string): boolean {
  const install = dockerfile.search(/\bbun (?:install|i|ci)\b/);
  if (install < 0) return false;
  const before = dockerfile.slice(0, install);
  return !before.includes("patches") && !/^\s*(?:COPY|ADD)\s+(?:--\S+\s+)*\.\/?\s/im.test(before);
}

export function checkPatches(cwd: string): CheckResult | undefined {
  if (needsTsrsPatch(cwd)) {
    return {
      id: "patches",
      status: "warn",
      detail: `SvelteKit cannot build with ${PATCHED} under Bun without the kit's patch`,
      fix: "run hmziq-brand init, then bun install",
    };
  }
  const root = installRoot(cwd);
  const names = Object.keys(sectionOf(parsed(manifestText(root)), "patchedDependencies"));
  if (names.length === 0) return undefined;
  const forgetful = [...new Set([root, cwd])].flatMap((dir) =>
    readdirSync(dir)
      .filter((name) => /^(?:Dockerfile|Containerfile)(?:\.|$)|\.Dockerfile$/i.test(name))
      .map((name) => join(dir, name))
      .filter((file) => forgetsPatches(readFileSync(file, "utf8"))),
  );
  if (forgetful.length === 0) return { id: "patches", status: "ok", detail: names.join(", ") };
  return {
    id: "patches",
    status: "warn",
    detail: `${forgetful.map((file) => relative(cwd, file)).join(", ")} runs bun install without patches/`,
    fix: "add COPY patches ./patches before bun install",
  };
}
