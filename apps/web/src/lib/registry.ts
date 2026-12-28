import { readFile } from "node:fs/promises";
import { join } from "node:path";

export interface RegistryFile {
  path: string;
  target: string;
  content: string;
  /** Component language of the file. Files every language shares have none. */
  ui?: string;
}

export interface RegistryItem {
  name: string;
  type: string;
  title?: string;
  description?: string;
  dependencies: string[];
  registryDependencies: string[];
  files: RegistryFile[];
}

const defaultAliases: Record<string, string> = {
  ui: "@/components/ui",
  blocks: "@/components/blocks",
  components: "@/components",
  hooks: "@/hooks",
  utils: "@/lib/utils",
};

const registryDir = join(process.cwd(), "public", "r");

export async function getRegistryItem(name: string): Promise<RegistryItem> {
  const raw = await readFile(join(registryDir, `${name}.json`), "utf8");
  return JSON.parse(raw) as RegistryItem;
}

export function withDefaultAliases(source: string) {
  return source.replace(/\{\{(\w+)\}\}/g, (match, key: string) => defaultAliases[key] ?? match);
}

export interface RegistryIndexEntry {
  name: string;
  type: string;
  title?: string;
  description?: string;
  category?: string;
  /** Registry id, the number page codes are made of. */
  id?: number;
  /** Pro blocks need a license (stage 3). */
  pro?: boolean;
}

/**
 * The registry's items for the site's catalog. Pro blocks are left out until
 * the site can show their previews: their source lives in the private Pro
 * registry, while the CLI still finds them in public/r/index.json.
 */
export async function getRegistryIndex(): Promise<RegistryIndexEntry[]> {
  const raw = await readFile(join(registryDir, "index.json"), "utf8");
  return (JSON.parse(raw) as RegistryIndexEntry[]).filter((entry) => !entry.pro);
}
