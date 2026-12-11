import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  dimensions,
  exportFiles,
  exportsDir,
  manifestPath,
  publicCopies,
  rendererVersions,
  root,
  targetDigest,
  targets,
  type Target,
} from "./assets/assets-lib.ts";
import { inputs as mediaInputs, rendererVersions as mediaRenderers } from "../assets/video/source/scripts/manifest.ts";

type Manifest = {
  digest: string;
  renderers: Record<string, string>;
  inputs: { path: string; sha256: string }[];
  files: { path: string; sha256: string; bytes: number; width?: number; height?: number }[];
};
type InputDigest = { inputs: { path: string; sha256: string }[]; sha256: string };
type PublicCopy = { id: string; from: string; to: string; files: string[] };

const sha256 = (bytes: Uint8Array | string): string => createHash("sha256").update(bytes).digest("hex");
const problems: string[] = [];
const bytesMode = process.argv.includes("--bytes");
const mediaMode = process.argv.includes("--media");

function bytesProblems(target: Target, dir: string, fix: string): string[] {
  const found: string[] = [];
  const tmp = mkdtempSync(join(tmpdir(), "check-assets-"));
  try {
    const run = spawnSync(
      process.execPath,
      [join(root, "scripts/assets/render-assets.ts"), "--only", target.id, "--emit", tmp],
      { encoding: "utf8" },
    );
    if (run.status !== 0) {
      found.push(
        `${target.id}: the byte-compare re-render failed — ${run.stderr.trim() || run.stdout.trim() || "no output"}`,
      );
      return found;
    }
    const fresh = [...exportFiles(tmp)];
    for (const rel of fresh) {
      const committed = join(dir, rel);
      if (!existsSync(committed)) {
        found.push(`${target.id}: ${rel} renders here but isn't committed — ${fix}`);
        continue;
      }
      if (sha256(readFileSync(committed)) !== sha256(readFileSync(join(tmp, rel)))) {
        found.push(`${target.id}: ${rel} renders differently on this machine than the committed export — ${fix}`);
      }
    }
    return found;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

for (const target of mediaMode ? [] : targets) {
  const fix = `run bun run render-assets --only ${target.id}`;
  const dir = exportsDir(target);

  if (!existsSync(manifestPath(target))) {
    problems.push(`${target.id}: no manifest.json in ${join(root, target.dir, "exports")} — ${fix}`);
    continue;
  }
  const manifest: Manifest = JSON.parse(readFileSync(manifestPath(target), "utf8"));

  let digest: InputDigest | null = null;
  try {
    digest = targetDigest(target);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    problems.push(`${target.id}: an input file is missing (${message}) — ${fix}`);
    continue;
  }
  const matter = JSON.stringify({ renderers: rendererVersions, settings: target.settings });
  const changed = digest.inputs
    .filter((input) => !manifest.inputs.some((m) => m.path === input.path && m.sha256 === input.sha256))
    .map((input) => input.path);
  const gone = manifest.inputs.filter((m) => !digest.inputs.some((input) => input.path === m.path)).map((m) => m.path);
  const stale =
    manifest.digest !== digest.sha256 ||
    JSON.stringify(manifest.renderers) !== JSON.stringify(rendererVersions) ||
    changed.length > 0 ||
    gone.length > 0;
  if (stale) {
    const why = [
      changed.length && `changed: ${changed.join(", ")}`,
      gone.length && `no longer an input: ${gone.join(", ")}`,
      manifest.digest !== digest.sha256 &&
        !changed.length &&
        !gone.length &&
        `renderers or settings changed (${matter})`,
    ]
      .filter(Boolean)
      .join("; ");
    problems.push(`${target.id}: inputs changed since the last render — ${why} — ${fix}`);
  }

  for (const file of manifest.files) {
    const path = join(dir, file.path);
    if (!existsSync(path)) {
      problems.push(`${target.id}: ${file.path} is missing — ${fix}`);
      continue;
    }
    const bytes = readFileSync(path);
    const dims = dimensions(file.path, bytes);
    if (
      bytes.length !== file.bytes ||
      sha256(bytes) !== file.sha256 ||
      dims.width !== file.width ||
      dims.height !== file.height
    ) {
      problems.push(`${target.id}: ${file.path} changed (size ${bytes.length}, manifest says ${file.bytes}) — ${fix}`);
    }
  }

  for (const rel of existsSync(dir) ? [...exportFiles(dir)] : []) {
    if (rel !== "manifest.json" && !manifest.files.some((file) => file.path === rel)) {
      problems.push(`${target.id}: ${rel} is in exports/ but not in the manifest — ${fix}`);
    }
  }

  if (bytesMode) problems.push(...bytesProblems(target, dir, fix));
}

const mediaTargets = [
  { id: "video", dir: "assets/video/exports", command: "render:video" },
  { id: "motion", dir: "assets/motion/exports", command: "render:motion" },
];

for (const media of mediaMode ? mediaTargets : []) {
  const fix = `run bun run ${media.command}`;
  const path = join(root, media.dir, "manifest.json");
  if (!existsSync(path)) {
    problems.push(`${media.id}: no manifest.json in ${join(root, media.dir)} — ${fix}`);
    continue;
  }
  const manifest: {
    inputs: { path: string; sha256: string }[];
    renderers: Record<string, string>;
    files?: { path: string; sha256: string; bytes: number }[];
  } = JSON.parse(readFileSync(path, "utf8"));
  const current = mediaInputs();
  const changed = current
    .filter((input) => !manifest.inputs.some((m) => m.path === input.path && m.sha256 === input.sha256))
    .map((input) => input.path);
  const gone = manifest.inputs.filter((m) => !current.some((input) => input.path === m.path)).map((m) => m.path);
  const renderersChanged = JSON.stringify(manifest.renderers) !== JSON.stringify(mediaRenderers);
  if (changed.length || gone.length || renderersChanged) {
    const why = [
      changed.length && `changed: ${changed.join(", ")}`,
      gone.length && `no longer an input: ${gone.join(", ")}`,
      renderersChanged && "renderer versions changed",
    ]
      .filter(Boolean)
      .join("; ");
    problems.push(`${media.id}: inputs changed since the last render — ${why} — ${fix}`);
  }
  for (const file of manifest.files ?? []) {
    const filePath = join(root, media.dir, file.path);
    if (!existsSync(filePath)) {
      problems.push(`${media.id}: ${file.path} is missing — ${fix}`);
      continue;
    }
    const bytes = readFileSync(filePath);
    if (bytes.length !== file.bytes || sha256(bytes) !== file.sha256) {
      problems.push(`${media.id}: ${file.path} changed (size ${bytes.length}, manifest says ${file.bytes}) — ${fix}`);
    }
  }
}

for (const copy of mediaMode ? [] : (publicCopies as PublicCopy[])) {
  const fix = `run bun run render-assets`;
  for (const file of copy.files) {
    const from = join(root, copy.from, file);
    const to = join(root, copy.to, file);
    if (!existsSync(from)) {
      problems.push(`${copy.id}: ${join(copy.from, file)} doesn't exist — run bun run render-assets --only logos`);
      continue;
    }
    if (!existsSync(to)) {
      problems.push(`${copy.id}: ${join(copy.to, file)} is missing — ${fix}`);
      continue;
    }
    if (sha256(readFileSync(from)) !== sha256(readFileSync(to))) {
      problems.push(`${copy.id}: ${join(copy.to, file)} doesn't match ${join(copy.from, file)} — ${fix}`);
    }
  }
}

if (problems.length) {
  console.error("Generated assets are out of date:");
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(
  mediaMode
    ? `All ${mediaTargets.length} media target(s) match their manifests and inputs.`
    : `All ${targets.length} asset target(s) match their manifests and inputs, and every public copy matches${bytesMode ? ", and a fresh render matches every committed export byte for byte" : ""}.`,
);
