import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseTensoConfig, type TensoConfig } from "@tenso-ui/core";
import { readProjectPaths, resolveWithMappings } from "./project-paths.js";
import { tensoCommand } from "./invocation.js";

export const CONFIG_FILENAME = "wireframe.json";

export function getConfigPath(cwd: string) {
  return path.join(cwd, CONFIG_FILENAME);
}

export function configExists(cwd: string) {
  return existsSync(getConfigPath(cwd));
}

export function loadConfig(cwd: string): TensoConfig {
  const configPath = getConfigPath(cwd);
  if (!existsSync(configPath)) {
    throw new Error(`Could not find ${CONFIG_FILENAME} in ${cwd}. Run "${tensoCommand("init")}" first.`);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(configPath, "utf-8"));
  } catch (error) {
    throw new Error(
      `${CONFIG_FILENAME} isn't valid JSON (${(error as Error).message}). Fix it, or delete it and run "${tensoCommand("init")}".`,
    );
  }
  try {
    return parseTensoConfig(raw);
  } catch (error) {
    const issues = (error as { issues?: { path: PropertyKey[]; message: string }[] }).issues;
    if (!issues) throw error;
    const details = issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`).join("; ");
    throw new Error(`${CONFIG_FILENAME} has invalid settings: ${details}.`);
  }
}

/**
 * Config for read-only commands (list, view) that should also work before
 * "tenso init": uses wireframe.json when present, otherwise the defaults
 * that "tenso init --yes" would write.
 */
/** The config of a project that has no wireframe.json yet: default aliases and the default registry. */
export function defaultConfig(): TensoConfig {
  return parseTensoConfig({
    tailwind: { css: "app/globals.css" },
    aliases: { components: "@/components", ui: "@/components/ui", utils: "@/lib/utils" },
  });
}

export function loadConfigOrDefault(cwd: string): TensoConfig {
  if (configExists(cwd)) return loadConfig(cwd);
  return defaultConfig();
}

export function saveConfig(cwd: string, config: TensoConfig) {
  writeFileSync(getConfigPath(cwd), JSON.stringify(config, null, 2) + "\n", "utf-8");
}

/**
 * Turns an import alias like "@/components/ui" into a filesystem path
 * relative to the project, using the `paths` in tsconfig.json or
 * jsconfig.json (so "@/*" -> "./src/*" puts files under src/).
 *
 * Any alias with no matching mapping returns null, plain paths included
 * ("components/ui", "@/components", "@acme/ui/components", "#components"):
 * the files would import each other through a specifier the project can't
 * resolve, or land in a folder named after it.
 */
export function tryAliasToFsPath(alias: string, cwd: string): string | null {
  const resolved = resolveWithMappings(alias, readProjectPaths(cwd).mappings);
  return resolved ? path.relative(path.resolve(cwd), resolved) : null;
}

/**
 * What to add so "@/*" resolves: the `paths` line in the config TypeScript
 * reads for the app (tsconfig.app.json in a Vite project, whose tsconfig.json
 * only references it) and, with a vite.config, the matching resolve.alias.
 */
export function aliasSetupHint(cwd: string): string {
  const target = existsSync(path.join(cwd, "src")) ? "./src/*" : "./*";
  const file =
    ["tsconfig.app.json", "tsconfig.json", "jsconfig.json"].find((name) => existsSync(path.join(cwd, name))) ??
    "tsconfig.json";
  const lines = [`Add to compilerOptions in ${file}: "paths": { "@/*": ["${target}"] }`];
  const viteConfig = ["vite.config.ts", "vite.config.mts", "vite.config.js", "vite.config.mjs"].find((name) =>
    existsSync(path.join(cwd, name)),
  );
  if (viteConfig && !existsSync(path.join(cwd, "astro.config.mjs")) && !existsSync(path.join(cwd, "astro.config.ts"))) {
    const dir = target === "./src/*" ? "./src" : ".";
    lines.push(
      `and to ${viteConfig}: resolve: { alias: { "@": path.resolve(import.meta.dirname, "${dir}") } } (import path from "node:path")`,
    );
  }
  return lines.join(", ");
}

/** Like `tryAliasToFsPath`, but fails with what to do when the alias can't be resolved. */
export function aliasToFsPath(alias: string, cwd: string): string {
  const resolved = tryAliasToFsPath(alias, cwd);
  if (resolved !== null) return resolved;
  if (/^(\.\/)?[\w.-]/.test(alias)) {
    // A plain path would end up as `from "components/ui/button"`, which nothing resolves without a "paths" entry.
    throw new Error(
      `The alias "${alias}" isn't in the "paths" of tsconfig.json or jsconfig.json, so the files tenso writes couldn't import each other. Use an alias such as "@/${alias.replace(/^\.\//, "")}" in ${CONFIG_FILENAME}. ${aliasSetupHint(cwd)}. Nothing was written.`,
    );
  }
  if (alias.startsWith("@/")) {
    throw new Error(
      `The alias "${alias}" isn't in the "paths" of tsconfig.json or jsconfig.json, so the files tenso writes couldn't import each other. ${aliasSetupHint(cwd)}. Nothing was written.`,
    );
  }
  throw new Error(
    [
      `Can't tell which folder the alias "${alias}" points to: it isn't in the "paths" of tsconfig.json or jsconfig.json.`,
      `Add it there, or change the alias in ${CONFIG_FILENAME}.`,
      `If it points to another package of a monorepo, run tenso inside that package instead: tenso/ui doesn't install across packages yet.`,
    ].join(" "),
  );
}
