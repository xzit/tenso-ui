import { pc } from "../colors.js";
import { loadConfigOrDefault } from "../config.js";
import { DEFAULT_NAMESPACE, fetchRegistryIndex } from "../registry-client.js";
import { tensoCommand } from "../invocation.js";

const TYPE_LABELS: Record<string, string> = {
  "registry:ui": "Primitives",
  "registry:block": "Blocks",
  "registry:lib": "Utilities",
};

/** Values of `--type`: registry item types without the "registry:" prefix. */
export const ITEM_TYPES = ["ui", "block", "lib", "hook", "component"] as const;

export async function listCommand(cwd: string, opts: { type?: string; json?: boolean; registry?: string } = {}) {
  if (opts.type !== undefined && !(ITEM_TYPES as readonly string[]).includes(opts.type)) {
    throw new Error(`Unknown type "${opts.type}". Use one of: ${ITEM_TYPES.join(", ")}.`);
  }
  const config = loadConfigOrDefault(cwd);
  const namespace = opts.registry ?? DEFAULT_NAMESPACE;
  const index = await fetchRegistryIndex(config, namespace);
  const entries = opts.type ? index.filter((entry) => entry.type === `registry:${opts.type}`) : index;

  if (opts.json) {
    console.log(JSON.stringify(entries, null, 2));
    return;
  }

  const groups = new Map<string, typeof entries>();
  for (const entry of entries) groups.set(entry.type, [...(groups.get(entry.type) ?? []), entry]);
  for (const [type, group] of groups) {
    console.log(pc.bold(`\n${TYPE_LABELS[type] ?? type}`));
    const width = Math.max(...group.map((entry) => entry.name.length));
    for (const entry of group) {
      const lock = entry.pro ? pc.yellow(" (Pro)") : "";
      console.log(`  ${entry.name.padEnd(width)}  ${pc.dim(entry.description ?? "")}${lock}`);
    }
  }
  console.log(
    pc.dim(
      `\n${entries.length} ${entries.length === 1 ? "item" : "items"}. Add one with: ${tensoCommand(`add ${namespace === DEFAULT_NAMESPACE ? "" : `${namespace}/`}<name>`)}`,
    ),
  );
}
