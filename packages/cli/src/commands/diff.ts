import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pc } from "../colors.js";
import type { RegistryItem } from "@tenso-ui/core";
import { loadConfig } from "../config.js";
import { filesForUi, resolveContentPlaceholders, resolveTargetPath } from "../installer.js";
import { diffLines, formatUnifiedDiff } from "../line-diff.js";
import { hasProAccess } from "../auth.js";
import {
  fetchProItemNames,
  fetchRegistryIndex,
  fetchRegistryItem,
  proLockedMessage,
  RegistryAuthError,
} from "../registry-client.js";
import { tensoCommand } from "../invocation.js";

export type FileStatus = "unchanged" | "changed" | "missing";

export interface FileDiff {
  item: string;
  target: string;
  path: string;
  status: FileStatus;
  /** Unified diff from your file (-) to the registry version (+). Empty when unchanged or missing. */
  diff: string;
}

export interface DiffResult {
  files: FileDiff[];
  /** Items that could not be read, such as Pro items without a license. */
  skipped: { item: string; reason: string }[];
}

function compareItem(item: RegistryItem, config: Parameters<typeof resolveTargetPath>[1], cwd: string): FileDiff[] {
  return filesForUi(item, config).map((file) => {
    const absolute = resolveTargetPath(file.target, config, cwd);
    const relative = path.relative(cwd, absolute);
    if (!existsSync(absolute)) {
      return { item: item.name, target: file.target, path: relative, status: "missing", diff: "" };
    }
    const local = readFileSync(absolute, "utf-8");
    const upstream = resolveContentPlaceholders(file.content, config);
    if (local === upstream) {
      return { item: item.name, target: file.target, path: relative, status: "unchanged", diff: "" };
    }
    return {
      item: item.name,
      target: file.target,
      path: relative,
      status: "changed",
      diff: formatUnifiedDiff(diffLines(local, upstream)),
    };
  });
}

/**
 * Compares items in the project with the registry. With no names, checks
 * every registry item that has at least one file in the project, leaving
 * out Pro blocks when there's no sign-in or API key to fetch them with.
 */
export async function computeDiff(names: string[], cwd: string): Promise<DiffResult> {
  const config = loadConfig(cwd);
  const explicit = names.length > 0;
  const pro = await fetchProItemNames(config);
  const access = hasProAccess();
  if (!explicit) {
    names = (await fetchRegistryIndex(config)).filter((entry) => access || !entry.pro).map((entry) => entry.name);
  }

  const files: FileDiff[] = [];
  const skipped: DiffResult["skipped"] = [];
  for (const name of names) {
    if (pro.has(name) && !access) {
      skipped.push({ item: name, reason: proLockedMessage(name) });
      continue;
    }
    let item: RegistryItem;
    try {
      item = await fetchRegistryItem(name, config, { pro: pro.has(name) });
    } catch (err) {
      // Unasked-for Pro blocks are only a guess at what's installed, so a lock or a miss isn't worth a word.
      if (!explicit && pro.has(name)) continue;
      if (err instanceof RegistryAuthError) {
        skipped.push({ item: name, reason: err.message });
        continue;
      }
      throw err;
    }
    const itemFiles = compareItem(item, config, cwd);
    if (!explicit && itemFiles.every((file) => file.status === "missing")) continue;
    files.push(...itemFiles);
  }
  return { files, skipped };
}

export async function diffCommand(names: string[], cwd: string, opts: { json?: boolean } = {}) {
  const result = await computeDiff(names, cwd);

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  for (const skip of result.skipped) console.log(pc.yellow(`🔒 ${skip.reason}`));
  if (result.files.length === 0) {
    console.log(pc.dim("No registry items found in this project."));
    return;
  }

  for (const file of result.files) {
    if (file.status === "unchanged") continue;
    if (file.status === "missing") {
      console.log(pc.yellow(`- ${file.path} (${file.item}) is not in your project`));
      continue;
    }
    console.log(pc.bold(`\n${file.path}`) + pc.dim(` (${file.item})`));
    for (const line of file.diff.split("\n")) {
      if (line.startsWith("@@")) console.log(pc.cyan(line));
      else if (line.startsWith("+")) console.log(pc.green(line));
      else if (line.startsWith("-")) console.log(pc.red(line));
      else console.log(pc.dim(line));
    }
  }

  const changed = result.files.filter((file) => file.status === "changed").length;
  const unchanged = result.files.filter((file) => file.status === "unchanged").length;
  console.log(
    pc.dim(
      `\n${changed} changed, ${unchanged} up to date. Lines with - are yours, lines with + are the registry's. ` +
        `Run "${tensoCommand("add <name> --overwrite")}" to take the registry version.`,
    ),
  );
}
