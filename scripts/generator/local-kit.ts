
import { execSync, spawn } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));

export type RegistryServer = { kill(): void; url: string };

export function isCoreOnNpm(version: string): boolean {
  if (version === "0.0.0") return false;
  try {
    execSync(`bun pm view @hmziq/brand-core@${version} version`, { cwd: root, stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

export type PackedCore = { spec: string; cleanup(): void };

/** Packs core into a temp folder. `spec` is a `file:` spec for the tarball: call `cleanup` once the caller has copied it. */
export function packCore(): PackedCore {
  const outDir = mkdtempSync(join(tmpdir(), "brand-core-pack-"));
  const cleanup = (): void => rmSync(outDir, { recursive: true, force: true });
  const pkgDir = join(root, "packages/brand-core");
  try {
    // bun pm pack runs `prepare` without the package's bin folder on PATH, so tsup
    // is missing there; the build runs first and the pack skips lifecycle scripts.
    execSync("bun run build", { cwd: pkgDir, stdio: "pipe" });
    execSync("bun pm pack --ignore-scripts", { cwd: pkgDir, stdio: "pipe" });
    const tgz = execSync("ls *.tgz", { cwd: pkgDir, shell: "/bin/sh" }).toString().trim().split("\n").pop();
    cpSync(join(pkgDir, tgz), join(outDir, tgz));
    rmSync(join(pkgDir, tgz), { force: true });
    return { spec: `file:${join(outDir, tgz)}`, cleanup };
  } catch (error) {
    cleanup();
    throw error;
  }
}

export function buildRegistries(): void {
  execSync(`bun ${join(root, "scripts/generator/build-registries.ts")}`, { cwd: root, stdio: "pipe" });
}

/** Serves dist/registries from its own process: the installs run under spawnSync, which would freeze one here. */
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
