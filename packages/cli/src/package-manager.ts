import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

export type PackageManager = "pnpm" | "yarn" | "bun" | "npm";

/**
 * The environment for package manager processes the CLI starts. `npx -p <pkg>`
 * (`npm exec --package`) exports npm_config_package to its children, so a
 * nested `npx -y create-astro@latest` would look for a `create-astro@latest`
 * binary inside <pkg> instead of fetching the starter.
 */
export function childEnv(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const { npm_config_package: _package, ...rest } = env;
  return rest;
}

const LOCKFILES_BY_PM: Record<PackageManager, string[]> = {
  pnpm: ["pnpm-lock.yaml"],
  yarn: ["yarn.lock"],
  bun: ["bun.lock", "bun.lockb"],
  npm: ["package-lock.json"],
};

/**
 * Walks up the directory tree looking for a lockfile, up to the filesystem
 * root. Needed in monorepos, where the lockfile usually lives at the
 * workspace root rather than in each app or package.
 */
function findLockfileUpwards(startDir: string): PackageManager | null {
  let dir = startDir;
  while (true) {
    for (const [pm, lockfiles] of Object.entries(LOCKFILES_BY_PM) as [PackageManager, string[]][]) {
      if (lockfiles.some((lockfile) => existsSync(path.join(dir, lockfile)))) return pm;
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null; // reached the filesystem root
    dir = parent;
  }
}

/**
 * Detects the package manager from the lockfile, searching up from `cwd`.
 * Defaults to pnpm.
 */
export function detectPackageManager(cwd: string): PackageManager {
  return findLockfileUpwards(cwd) ?? "pnpm";
}

function alreadyInstalled(cwd: string, pkgName: string): boolean {
  const pkgJsonPath = path.join(cwd, "package.json");
  if (!existsSync(pkgJsonPath)) return false;
  try {
    const pkg = JSON.parse(readFileSync(pkgJsonPath, "utf-8"));
    return Boolean(pkg.dependencies?.[pkgName] || pkg.devDependencies?.[pkgName]);
  } catch {
    return false;
  }
}

/**
 * Whether every package is both listed in package.json and present in the
 * project's own node_modules. pnpm 11 exits with an error when any dependency
 * has build scripts nobody approved, even though it installed everything, so a
 * failed install only counts when this is false. pnpm already printed how to
 * approve them.
 */
export function areInPlace(cwd: string, packages: string[]): boolean {
  return packages.every((p) => alreadyInstalled(cwd, p) && existsSync(path.join(cwd, "node_modules", p)));
}

/** Every package in the project's package.json. */
export function listedPackages(cwd: string): string[] {
  const pkg = JSON.parse(readFileSync(path.join(cwd, "package.json"), "utf-8"));
  return Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
}

/** The packages of `packages` that package.json doesn't list yet. */
export function pendingPackages(cwd: string, packages: string[]): string[] {
  return packages.filter((p) => !alreadyInstalled(cwd, p));
}

const ADD_COMMAND: Record<PackageManager, string[]> = {
  pnpm: ["add"],
  yarn: ["add"],
  bun: ["add"],
  npm: ["install"],
};

/**
 * The command that installs the packages of `packages` the project doesn't
 * have yet, e.g. "pnpm add cn", for messages that leave installing to the
 * user. Null when every package is already installed.
 */
export function addCommandLine(cwd: string, packages: string[]): string | null {
  const pending = packages.filter((p) => !alreadyInstalled(cwd, p));
  if (pending.length === 0) return null;
  const pm = detectPackageManager(cwd);
  return [pm, ...ADD_COMMAND[pm], ...pending].join(" ");
}

/**
 * Installs `packages` with the detected package manager, skipping those
 * already in package.json. With `quiet`, the package manager's output goes to
 * stderr instead of stdout. Doesn't throw on failure: it returns the result so
 * the caller decides how to report it, since the user can install by hand.
 */
export function installDependencies(
  cwd: string,
  packages: string[],
  opts: { quiet?: boolean } = {},
): { installed: string[]; skipped: string[]; ok: boolean; error?: string } {
  const pending = packages.filter((p) => !alreadyInstalled(cwd, p));
  const skipped = packages.filter((p) => alreadyInstalled(cwd, p));

  if (pending.length === 0) {
    return { installed: [], skipped, ok: true };
  }

  const pm = detectPackageManager(cwd);
  const args = [...ADD_COMMAND[pm], ...pending];

  // quiet: keep stdout free for callers that own it (tenso mcp speaks JSON-RPC there).
  const result = spawnSync(pm, args, {
    cwd,
    env: childEnv(),
    stdio: opts.quiet ? ["ignore", process.stderr, process.stderr] : "inherit",
  });

  const failed = result.error || result.status !== 0;
  if (failed && !areInPlace(cwd, pending)) {
    return {
      installed: [],
      skipped,
      ok: false,
      error: result.error?.message ?? `"${pm} ${args.join(" ")}" exited with code ${result.status}`,
    };
  }

  return { installed: pending, skipped, ok: true };
}
