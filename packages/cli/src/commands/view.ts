import { pc } from "../colors.js";
import { hasProAccess } from "../auth.js";
import type { RegistryItem } from "@tenso-ui/core";
import { loadConfigOrDefault } from "../config.js";
import { filesForUi, resolveContentPlaceholders } from "../installer.js";
import { fetchProItemNames, fetchRegistryItem, proLockedMessage } from "../registry-client.js";

/**
 * Prints registry items without installing them: metadata, dependencies and
 * the source of each file, with import aliases resolved for this project.
 */
export async function viewCommand(names: string[], cwd: string, opts: { json?: boolean } = {}) {
  const config = loadConfigOrDefault(cwd);
  const pro = await fetchProItemNames(config);
  const items: RegistryItem[] = [];
  for (const name of names) {
    if (pro.has(name) && !hasProAccess()) throw new Error(proLockedMessage(name));
    const item = await fetchRegistryItem(name, config, { pro: pro.has(name) });
    items.push({
      ...item,
      files: filesForUi(item, config).map((file) => ({
        ...file,
        target: resolveContentPlaceholders(file.target, config),
        content: resolveContentPlaceholders(file.content, config),
      })),
    });
  }

  if (opts.json) {
    console.log(JSON.stringify(items, null, 2));
    return;
  }

  for (const item of items) {
    console.log(pc.bold(`\n${item.title ?? item.name}`) + pc.dim(`  ${item.name}@${item.version}`));
    if (item.description) console.log(item.description);
    const meta: [string, string | undefined][] = [
      ["type", item.type],
      ["category", item.category],
      ["id", item.id === undefined ? undefined : String(item.id)],
      ["pro", item.pro ? "yes" : undefined],
      ["preview", item.preview],
      ["depends on", item.registryDependencies.join(", ") || undefined],
      ["npm packages", item.dependencies.join(", ") || undefined],
    ];
    for (const [label, value] of meta) {
      if (value) console.log(pc.dim(`  ${label.padEnd(12)} `) + value);
    }
    for (const file of item.files) {
      console.log(pc.cyan(`\n── ${file.target}`));
      console.log(file.content.trimEnd());
    }
  }
}
