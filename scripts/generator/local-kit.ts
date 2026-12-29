import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));

export type RegistryServer = { kill(): void; url: string };

function runSync(argv: string[], cwd: string): void {
  const result = Bun.spawnSync(argv, { cwd, stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) {
    const detail = result.stderr.toString().trim() || result.stdout.toString().trim();
    throw new Error(
      detail
        ? `\`${argv.join(" ")}\` exited ${result.exitCode}: ${detail}`
        : `\`${argv.join(" ")}\` exited ${result.exitCode}`,
    );
  }
}

export function isCoreOnNpm(version: string): boolean {
  if (version === "0.0.0") return false;
  try {
    const result = Bun.spawnSync(["bun", "pm", "view", `@hmziqrs/brand-core@${version}`, "version"], {
      cwd: root,
      stdout: "pipe",
      stderr: "pipe",
    });
    return result.exitCode === 0;
  } catch {
    return false;
  }
}

export type PackedCore = { spec: string; cleanup(): void };

async function runAsync(argv: string[], cwd: string): Promise<void> {
  const proc = Bun.spawn(argv, { cwd, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (code !== 0) {
    const detail = stderr.trim() || stdout.trim();
    throw new Error(
      detail ? `\`${argv.join(" ")}\` exited ${code}: ${detail}` : `\`${argv.join(" ")}\` exited ${code}`,
    );
  }
}

async function packPackageAsync(name: string): Promise<PackedCore> {
  const outDir = mkdtempSync(join(tmpdir(), `${name}-pack-`));
  const cleanup = (): void => rmSync(outDir, { recursive: true, force: true });
  const pkgDir = join(root, "packages", name);
  try {
    await runAsync(["bun", "pm", "pack", "--ignore-scripts", "--destination", outDir], pkgDir);
    const tgz = readdirSync(outDir).find((file) => file.endsWith(".tgz"));
    if (!tgz) throw new Error(`bun pm pack wrote no tarball in ${outDir}`);
    return { spec: `file:${join(outDir, tgz)}`, cleanup };
  } catch (error) {
    cleanup();
    throw error;
  }
}

export async function packLocalKit(): Promise<{ core: PackedCore; textures: PackedCore; check: PackedCore }> {
  if (process.env.BRAND_ALREADY_BUILT !== "1") {
    await runAsync(["bun", join(root, "scripts/ensure-built.ts")], root);
  }
  const [core, textures, check] = await Promise.all([
    packPackageAsync("brand-core"),
    packPackageAsync("brand-textures"),
    packPackageAsync("brand-check"),
  ]);
  return { core, textures, check };
}

function packPackage(name: string): PackedCore {
  const outDir = mkdtempSync(join(tmpdir(), `${name}-pack-`));
  const cleanup = (): void => rmSync(outDir, { recursive: true, force: true });
  const pkgDir = join(root, "packages", name);
  try {
    if (process.env.BRAND_ALREADY_BUILT !== "1") {
      runSync(["bun", join(root, "scripts/ensure-built.ts")], root);
    }
    runSync(["bun", "pm", "pack", "--ignore-scripts", "--destination", outDir], pkgDir);
    const tgz = readdirSync(outDir).find((file) => file.endsWith(".tgz"));
    if (!tgz) throw new Error(`bun pm pack wrote no tarball in ${outDir}`);
    return { spec: `file:${join(outDir, tgz)}`, cleanup };
  } catch (error) {
    cleanup();
    throw error;
  }
}

export function packCore(): PackedCore {
  return packPackage("brand-core");
}

export function packTextures(): PackedCore {
  return packPackage("brand-textures");
}

export function packCheck(): PackedCore {
  return packPackage("brand-check");
}

export function buildRegistries(): void {
  runSync(["bun", join(root, "scripts/generator/build-registries.ts")], root);
}

async function readListeningPort(child: Bun.Subprocess<"ignore", "pipe", "inherit">): Promise<number> {
  const reader = child.stdout.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const waitPort = async (): Promise<number> => {
    while (true) {
      const { done, value } = await reader.read();
      if (done) throw new Error("the registry server exited early");
      buffer += decoder.decode(value, { stream: true });
      const match = buffer.match(/LISTENING (\d+)/);
      if (match) return Number(match[1]);
    }
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error("the registry server did not start")), 15000);
  });
  const exited = child.exited.then(() => {
    throw new Error("the registry server exited early");
  });
  try {
    return await Promise.race([waitPort(), exited, timeout]);
  } catch (error) {
    child.kill();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function serveRegistries(extraArgs: string[] = []): Promise<RegistryServer> {
  const child = Bun.spawn(["bun", join(root, "scripts/generator/serve-registries.ts"), "--quiet", ...extraArgs], {
    cwd: root,
    stdin: "ignore",
    stdout: "pipe",
    stderr: "inherit",
  });
  const port = await readListeningPort(child);
  return { kill: () => child.kill(), url: `http://127.0.0.1:${port}` };
}
