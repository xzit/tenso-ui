import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { SUPPORTED_UI, type RegistryItem, type TensoConfig } from "@tenso-ui/core";
import { aliasToFsPath } from "./config.js";
import { fetchRegistryItem, proLockedMessage, RegistryAuthError } from "./registry-client.js";

const ALIAS_PLACEHOLDER = /\{\{(components|ui|utils|hooks|blocks)\}\}/g;

export interface ResolveTreeResult {
  items: RegistryItem[];
  /** Items that exist but need sign-in or purchase; they weren't installed. */
  locked: { name: string; message: string }[];
}

/**
 * Fetches `rootNames` and recursively resolves their `registryDependencies`,
 * returning the full list in install order (dependencies first, no
 * duplicates even when several items share one).
 *
 * A Pro item the user can't access doesn't fail the whole run: it (and
 * whatever depends only on it) is reported in `locked` and the rest is
 * installed.
 */
export async function resolveItemTree(
  rootNames: string[],
  config: TensoConfig,
  opts: { pro?: Set<string>; proAccess?: boolean } = {},
): Promise<ResolveTreeResult> {
  const resolved = new Map<string, RegistryItem>();
  const locked: { name: string; message: string }[] = [];

  async function visit(name: string): Promise<boolean> {
    if (resolved.has(name)) return true;
    if (opts.pro?.has(name) && opts.proAccess === false) {
      // No sign-in and no API key: don't ask the server for something it will refuse.
      if (!locked.some((entry) => entry.name === name)) locked.push({ name, message: proLockedMessage(name) });
      return false;
    }
    try {
      const item = forProjectUi(await fetchRegistryItem(name, config, { pro: opts.pro?.has(name) }), config);
      resolved.set(name, item);
      for (const dep of item.registryDependencies) {
        const depOk = await visit(dep);
        if (!depOk) {
          // The item can't work without this dependency, so it's dropped.
          resolved.delete(name);
          return false;
        }
      }
      return true;
    } catch (err) {
      if (err instanceof RegistryAuthError) {
        locked.push({ name: err.itemName, message: err.message });
        return false;
      }
      throw err;
    }
  }

  for (const name of rootNames) {
    await visit(name);
  }

  return { items: [...resolved.values()], locked };
}

/** The files of an item for the project's component language, plus the ones every language shares. */
export function filesForUi(item: RegistryItem, config: TensoConfig) {
  return item.files.filter((file) => !file.ui || file.ui === config.ui);
}

/**
 * Keeps the files of an item that match the project's component language
 * (`ui` in wireframe.json), and fails clearly when the item, or this CLI,
 * doesn't have that language yet.
 */
export function forProjectUi(item: RegistryItem, config: TensoConfig): RegistryItem {
  if (!SUPPORTED_UI.includes(config.ui)) {
    throw new Error(
      `wireframe.json sets "ui": "${config.ui}", but this version of tenso/ui only installs ${SUPPORTED_UI.join(", ")} components. Set "ui": "react".`,
    );
  }
  if (!item.ui.includes(config.ui)) {
    throw new Error(`"${item.name}" has no ${config.ui} version yet (available: ${item.ui.join(", ")}).`);
  }
  return { ...item, files: filesForUi(item, config) };
}

/** Replaces {{alias}} placeholders in source code with the project's real import aliases. */
export function resolveContentPlaceholders(content: string, config: TensoConfig): string {
  return content.replace(ALIAS_PLACEHOLDER, (_match, key: keyof TensoConfig["aliases"]) => {
    return config.aliases[key] ?? `{{${key}}}`;
  });
}

/**
 * Resolves a `target` like "{{ui}}/button.tsx" to an absolute path and
 * rejects any path outside the project (../, absolute paths), since a
 * third-party registry could try to write where it shouldn't.
 */
export function resolveTargetPath(target: string, config: TensoConfig, cwd: string): string {
  const withAliasPaths = target.replace(ALIAS_PLACEHOLDER, (_match, key: keyof TensoConfig["aliases"]) => {
    const alias = config.aliases[key];
    if (!alias) throw new Error(`Missing alias "${key}" in wireframe.json`);
    return aliasToFsPath(alias, cwd);
  });
  const root = path.resolve(cwd);
  const resolved = path.resolve(root, withAliasPaths);
  const relative = path.relative(root, resolved);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`Refusing to write "${target}": it resolves outside the project (${resolved}).`);
  }
  return resolved;
}

export interface WriteResult {
  item: RegistryItem;
  writtenFiles: string[];
  skippedFiles: string[];
}

export function writeItem(
  item: RegistryItem,
  config: TensoConfig,
  cwd: string,
  { overwrite = false }: { overwrite?: boolean } = {},
): WriteResult {
  const writtenFiles: string[] = [];
  const skippedFiles: string[] = [];
  const targets = item.files.map((file) => ({ file, targetPath: resolveTargetPath(file.target, config, cwd) }));

  for (const { file, targetPath } of targets) {
    if (existsSync(targetPath) && !overwrite) {
      skippedFiles.push(targetPath);
      continue;
    }

    mkdirSync(path.dirname(targetPath), { recursive: true });
    writeFileSync(targetPath, resolveContentPlaceholders(file.content, config), "utf-8");
    writtenFiles.push(targetPath);
  }

  return { item, writtenFiles, skippedFiles };
}
