import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));

export type RegistryServer = { kill(): void; url: string };

export function isCoreOnNpm(version: string): boolean {
  if (version === "0.0.0") return false;
  try {
    execFileSync("bun", ["pm", "view", `@hmziqrs/brand-core@${version}`, "version"], { cwd: root, stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

export type PackedCore = { spec: string; cleanup(): void };

function packPackage(name: string): PackedCore {
  const outDir = mkdtempSync(join(tmpdir(), `${name}-pack-`));
  const cleanup = (): void => rmSync(outDir, { recursive: true, force: true });
  const pkgDir = join(root, "packages", name);
  try {
    execFileSync("bun", [join(root, "scripts/ensure-built.ts")], { cwd: root, stdio: "pipe" });
    execFileSync("bun", ["pm", "pack", "--ignore-scripts", "--destination", outDir], { cwd: pkgDir, stdio: "pipe" });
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
  execFileSync("bun", [join(root, "scripts/generator/build-registries.ts")], { cwd: root, stdio: "pipe" });
}

export async function serveRegistries(extraArgs: string[] = []): Promise<RegistryServer> {
  const child = spawn("bun", [join(root, "scripts/generator/serve-registries.ts"), "--quiet", ...extraArgs], {
    cwd: root,
    stdio: ["ignore", "pipe", "inherit"],
  });
  const port = await new Promise<number>((resolvePort, reject) => {
    let buffer = "";
    const timer = setTimeout(() => reject(new Error("the registry server did not start")), 15000);
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      const match = buffer.match(/LISTENING (\d+)/);
      if (match) {
        clearTimeout(timer);
        resolvePort(Number(match[1]));
      }
    });
    child.on("exit", () => reject(new Error("the registry server exited early")));
  });
  return { kill: () => child.kill(), url: `http://127.0.0.1:${port}` };
}
