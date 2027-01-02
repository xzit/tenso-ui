import { existsSync } from "node:fs";
import path from "node:path";
import type { RegistryItem, TensoConfig } from "@tenso-ui/core";
import { loadConfig } from "../config.js";
import { resolveItemTree, resolveTargetPath, writeItem } from "../installer.js";
import { installDependencies } from "../package-manager.js";
import { hasProAccess } from "../auth.js";
import { fetchProItemNames } from "../registry-client.js";

/**
 * Everything `add` needs to know before touching the project: the resolved
 * items (dependencies first), where each file goes and which npm packages
 * are required. Planning writes nothing, so it backs `--dry-run` too.
 */
export interface AddPlan {
  config: TensoConfig;
  /** Directory the files and npm packages go to: the project root. */
  installCwd: string;
  requested: string[];
  items: RegistryItem[];
  /** Items pulled in through registryDependencies, not asked for directly. */
  addedDependencies: string[];
  /** Pro items the user can't access; they are left out of `items`. */
  locked: { name: string; message: string }[];
  /** Absolute target path of every file, keyed by its registry target. */
  targetPaths: Map<string, string>;
  /** Absolute paths of the planned files that are already in the project: kept unless overwriting. */
  existing: Set<string>;
  npmDependencies: string[];
  /** What the user has to fix by hand for the new components to work. */
  hints: string[];
}

export interface WrittenItem {
  name: string;
  /** Absolute paths. */
  writtenFiles: string[];
  skippedFiles: string[];
}

export interface NpmInstallResult {
  required: string[];
  installed: string[];
  alreadyInstalled: string[];
  /** True when installing was skipped on purpose (--skip-install). */
  skipped: boolean;
  error?: string;
}

export interface AddResult {
  plan: AddPlan;
  items: WrittenItem[];
  npm: NpmInstallResult;
}

/**
 * Files of the user's that take the import of a component that is a folder:
 * `@/components/ui/button` finds `button.tsx` (shadcn/ui's, for example)
 * before `button/index.ts`, so blocks that need the folder fail to build.
 */
function shadowingFiles(targets: Iterable<string>): string[] {
  return [...targets]
    .filter((target) => path.basename(target) === "index.ts")
    .flatMap((target) => [".mjs", ".js", ".mts", ".ts", ".jsx", ".tsx"].map((ext) => path.dirname(target) + ext))
    .filter((file) => existsSync(file));
}

export async function planAdd(names: string[], cwd: string, opts: { pro?: Set<string> } = {}): Promise<AddPlan> {
  const config = loadConfig(cwd);
  const installCwd = path.resolve(cwd);

  const pro = opts.pro ?? (await fetchProItemNames(config));
  const { items, locked } = await resolveItemTree(names, config, { pro, proAccess: hasProAccess() });

  const targetPaths = new Map<string, string>();
  const npmDependencies = new Set<string>();
  for (const item of items) {
    for (const file of item.files) {
      targetPaths.set(file.target, resolveTargetPath(file.target, config, installCwd));
    }
    for (const dep of item.dependencies) npmDependencies.add(dep);
  }

  const shadowing = shadowingFiles(targetPaths.values()).map((file) => relativePath(installCwd, file));

  return {
    config,
    installCwd,
    requested: names,
    items,
    addedDependencies: items.filter((item) => !names.includes(item.name)).map((item) => item.name),
    locked,
    targetPaths,
    existing: new Set([...targetPaths.values()].filter((file) => existsSync(file))),
    npmDependencies: [...npmDependencies],
    hints:
      shadowing.length > 0
        ? [
            `${shadowing.join(", ")} ${shadowing.length > 1 ? "have" : "has"} the same import as the folder of a tenso/ui component, so blocks load the file and the build fails. Rename or delete ${shadowing.length > 1 ? "them" : "it"}.`,
          ]
        : [],
  };
}

/**
 * Writes the plan's files. `overwrite` only replaces the items asked for by
 * name: dependencies such as utils may hold the user's own code, and taking
 * their registry version means naming them (`tenso add utils --overwrite`).
 */
export function writePlan(plan: AddPlan, opts: { overwrite?: boolean } = {}): WrittenItem[] {
  return plan.items.map((item) => {
    const overwrite = Boolean(opts.overwrite) && plan.requested.includes(item.name);
    const result = writeItem(item, plan.config, plan.installCwd, { overwrite });
    return { name: item.name, writtenFiles: result.writtenFiles, skippedFiles: result.skippedFiles };
  });
}

/**
 * Installs the plan's npm packages. With `quiet`, the package manager's own
 * output goes to stderr so stdout stays free (needed by `tenso mcp`).
 */
export function installPlanDependencies(
  plan: AddPlan,
  opts: { skipInstall?: boolean; quiet?: boolean } = {},
): NpmInstallResult {
  const required = plan.npmDependencies;
  if (required.length === 0 || opts.skipInstall) {
    return { required, installed: [], alreadyInstalled: [], skipped: Boolean(opts.skipInstall && required.length > 0) };
  }
  const result = installDependencies(plan.installCwd, required, { quiet: opts.quiet });
  return {
    required,
    installed: result.installed,
    alreadyInstalled: result.skipped,
    skipped: false,
    ...(result.ok ? {} : { error: result.error }),
  };
}

/** Plans, writes and installs in one call, printing nothing. */
export async function runAdd(
  names: string[],
  cwd: string,
  opts: { overwrite?: boolean; skipInstall?: boolean; quiet?: boolean } = {},
): Promise<AddResult> {
  const plan = await planAdd(names, cwd);
  const items = writePlan(plan, opts);
  const npm = installPlanDependencies(plan, opts);
  return { plan, items, npm };
}

/** Path relative to the install directory, with forward slashes. */
export function relativeToInstall(plan: AddPlan, file: string): string {
  return relativePath(plan.installCwd, file);
}

function relativePath(from: string, file: string): string {
  return path.relative(from, file).split(path.sep).join("/");
}
