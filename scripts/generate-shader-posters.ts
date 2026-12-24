import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

type Output = { suffix: string; width: number; height: number; format?: string };
type Manifest = { outputs: Output[]; presetIds: string[]; generatedFiles: { path: string; sha256: string }[] };

const root = fileURLToPath(new URL("..", import.meta.url));
const core = join(root, "packages/brand-core");
const textures = join(root, "packages/brand-textures");
const manifestPath = join(textures, "shader-posters-manifest.json");
const manifest: Manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const check = process.argv.includes("--check");

const pascal = (id: string): string =>
  id
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");
const hashOf = (file: string): string => {
  const entry = manifest.generatedFiles.find((f) => f.path === `packages/brand-textures/shader-textures/${file}`);
  if (!entry) throw new Error(`shader-posters-manifest.json has no generated file for ${file}`);
  return entry.sha256.slice(0, 10);
};

const outputs = manifest.outputs;
const largest = outputs.reduce((a, b) => (b.width > a.width ? b : a));
const smallest = outputs.reduce((a, b) => (b.width < a.width ? b : a));
const ascending = outputs.toSorted((a, b) => a.width - b.width);
const fileFor = (id: string, output: Output): string => `${id}-${output.suffix}.${output.format ?? "webp"}`;

function eager(): string {
  const lines: string[] = [];
  for (const id of manifest.presetIds) {
    for (const output of outputs)
      lines.push(`import ${pascal(id)}${output.suffix} from './shader-textures/${fileFor(id, output)}?url';`);
  }
  lines.push("", "export const shaderPosters = {");
  for (const id of manifest.presetIds) {
    const name = pascal(id);
    const srcset = ascending.map((o) => `\${${name}${o.suffix}} ${o.width}w`).join(", ");
    lines.push(
      `\t'${id}': { src: ${name}${largest.suffix}, small: ${name}${smallest.suffix}, srcset: \`${srcset}\`, width: ${largest.width}, height: ${largest.height} },`,
    );
  }
  lines.push("};", "");
  return lines.join("\n");
}

function lazy(): string {
  const lines: string[] = [
    'const folder = typeof __BRAND_TEXTURES_PATH__ === "string" ? __BRAND_TEXTURES_PATH__ : "_brand/textures/";',
    'const base = `${String(import.meta.env?.BASE_URL ?? "/").replace(/\\/?$/, "/")}${folder}`;',
    "const url = (file, v) => `${base}${file}?v=${v}`;",
    "",
    "export const shaderPosters = {",
  ];
  for (const id of manifest.presetIds) {
    const urls = Object.fromEntries(
      outputs.map((o) => [o.suffix, `url('${fileFor(id, o)}', '${hashOf(fileFor(id, o))}')`]),
    );
    const srcset = ascending.map((o) => `\${${urls[o.suffix]}} ${o.width}w`).join(", ");
    lines.push(
      `\t'${id}': { src: ${urls[largest.suffix]}, small: ${urls[smallest.suffix]}, srcset: \`${srcset}\`, width: ${largest.width}, height: ${largest.height} },`,
    );
  }
  lines.push("};", "");
  return lines.join("\n");
}

const types =
  "export declare const shaderPosters: Record<string, { src: string; small?: string; srcset: string; width: number; height: number }>\n";

const files: Record<string, { dir: string; text: string }> = {
  "shader-posters.js": { dir: textures, text: eager() },
  "shader-posters.d.ts": { dir: textures, text: types },
  "shader-posters-lazy.js": { dir: core, text: lazy() },
  "shader-posters-lazy.d.ts": { dir: core, text: types },
};

const stale: string[] = [];
for (const [name, { dir, text }] of Object.entries(files)) {
  const path = join(dir, name);
  const current = existsSync(path) ? readFileSync(path, "utf8") : null;
  if (current === text) continue;
  stale.push(name);
  if (!check) writeFileSync(path, text);
}

let manifestChanged = false;
for (const entry of manifest.generatedFiles) {
  const name = entry.path.replace(/^packages\/brand-textures\//, "");
  const text = files[name]?.text;
  if (text === undefined || entry.sha256 === sha256(text)) continue;
  entry.sha256 = sha256(text);
  manifestChanged = true;
}
if (manifestChanged) {
  stale.push("shader-posters-manifest.json");
  if (!check) writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}

if (check) {
  if (stale.length) {
    console.error(
      `Shader poster modules are out of date: ${stale.join(", ")}. Run bun scripts/generate-shader-posters.ts.`,
    );
    process.exit(1);
  }
  console.log("Shader poster modules match shader-posters-manifest.json.");
} else {
  console.log(stale.length ? `Wrote ${stale.join(", ")}.` : "Shader poster modules already up to date.");
}
