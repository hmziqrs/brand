import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../../../../", import.meta.url));
export const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

const inputFiles = [
  "packages/brand-core/theme.css",
  "packages/brand-core/palette.css",
  "packages/brand-core/system.css",
  "packages/brand-core/rings.css",
  "packages/brand-core/src/color.ts",
  "packages/brand-core/src/presets/hmziq.ts",
  "packages/brand-core/src/logo.ts",
  "assets/video/source/package.json",
  "assets/video/source/remotion.config.ts",
  "bun.lock",
];
const inputDirs = [
  "packages/brand-core/src/motion",
  "assets/fonts",
  "assets/video/source/src",
  "assets/video/source/scripts",
];

function* walk(dir: string): Generator<string> {
  for (const name of readdirSync(dir).sort()) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}

export function inputs() {
  const files = new Map<string, string>();
  const add = (abs: string) => files.set(relative(root, abs).split("\\").join("/"), sha256(readFileSync(abs)));
  for (const path of inputFiles) add(join(root, path));
  for (const dir of inputDirs) for (const abs of walk(join(root, dir))) add(abs);
  return [...files].map(([path, hash]) => ({ path, sha256: hash })).sort((a, b) => (a.path < b.path ? -1 : 1));
}

export const rendererVersions = (() => {
  const require = createRequire(join(root, "assets/video/source/package.json"));
  const at = (name: string): string =>
    (JSON.parse(readFileSync(require.resolve(`${name}/package.json`), "utf8")) as { version: string }).version;
  return { remotion: at("remotion"), "@remotion/renderer": at("@remotion/renderer") };
})();

export function digest(inputList: ReturnType<typeof inputs>, settings: unknown) {
  return sha256(Buffer.from(JSON.stringify({ inputs: inputList, renderers: rendererVersions, settings })));
}

export function fileEntry(
  name: string,
  bytes: Buffer,
  {
    width,
    height,
    duration,
    fps,
    codec,
  }: { width: number; height: number; duration: number; fps: number; codec: string },
) {
  return { path: name, sha256: sha256(bytes), bytes: bytes.length, width, height, duration, fps, codec };
}

export function faststarted(bytes: Buffer) {
  let at = 0;
  const head = bytes.subarray(0, 1 << 20);
  while (at + 8 <= head.length) {
    const type = head.toString("latin1", at + 4, at + 8);
    if (type === "moov") return true;
    if (type === "mdat") return false;
    const size = head.readUInt32BE(at);
    if (size <= 0 || at + size > head.length) return false;
    at += size;
  }
  return false;
}

export function writeManifest(dir: string, manifest: unknown) {
  writeFileSync(join(dir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
}

export function flag(name: string): string | boolean | undefined {
  const at = process.argv.indexOf(`--${name}`);
  if (at === -1) return undefined;
  const next = process.argv[at + 1];
  return next && !next.startsWith("--") ? next : true;
}
