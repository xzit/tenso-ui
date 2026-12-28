import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  registryIndexEntrySchema,
  tensoConfigSchema,
  type RegistryIndexEntry,
  type RegistryItem,
} from "@tenso-ui/core";
import { addAstroFiles } from "./astro.js";
import { compileItem, manifestSchema } from "./compile.js";
import { readExample } from "./examples.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT_DIR = join(ROOT, "dist");
const OUT_R_DIR = join(OUT_DIR, "r");

/**
 * Reads ids.json, the append-only name → id map behind page presets, and
 * checks it: every id a positive integer, no name or id twice, and the ids
 * exactly 1..N so a new block always takes the next number. Only blocks have
 * ids, since a preset is a list of blocks; primitives are found by name. Names
 * that are no longer blocks in registry.json are retired blocks: they keep their
 * id forever.
 */
function readIds(names: string[], errors: string[]) {
  const raw = readFileSync(join(ROOT, "ids.json"), "utf-8");
  // JSON.parse keeps the last of two equal keys without a word, so look at the text.
  const keys = [...raw.matchAll(/"([^"]+)"\s*:/g)].map((m) => m[1]);
  for (const key of new Set(keys.filter((key, i) => keys.indexOf(key) !== i))) {
    errors.push(`ids.json: "${key}" appears more than once`);
  }
  const ids = z.record(z.string(), z.number().int().positive()).parse(JSON.parse(raw));

  const byId = new Map<number, string>();
  for (const [name, id] of Object.entries(ids)) {
    const other = byId.get(id);
    if (other) errors.push(`ids.json: ${name} and ${other} share id ${id}`);
    byId.set(id, name);
  }
  const values = Object.values(ids).sort((a, b) => a - b);
  values.forEach((id, i) => {
    if (id !== i + 1)
      errors.push(`ids.json: ids must run 1..${values.length} with no gaps (found ${id} at position ${i + 1})`);
  });
  const next = values.length + 1;
  for (const name of names) {
    if (ids[name] === undefined)
      errors.push(`${name}: add "${name}": ${next} to ids.json (append-only, never reuse a number)`);
  }
  const retired = Object.keys(ids).filter((name) => !names.includes(name));
  return { ids, retired };
}

/** "hero-1" → "Hero1", the export every block file has. */
function exportName(name: string) {
  return name
    .split("-")
    .map((word) => word[0]!.toUpperCase() + word.slice(1))
    .join("");
}

async function build() {
  const manifest = manifestSchema.parse(JSON.parse(readFileSync(join(ROOT, "registry.json"), "utf-8")));
  const itemByFile = new Map(manifest.items.flatMap((item) => item.files.map((file) => [file, item.name])));
  const errors: string[] = [];
  const items: RegistryItem[] = [];
  const { ids, retired } = readIds(
    manifest.items.filter((item) => item.type === "registry:block").map((item) => item.name),
    errors,
  );
  const proEntries: RegistryIndexEntry[] = [];
  for (const item of manifest.items) {
    if (item.type !== "registry:block" && ids[item.name] !== undefined)
      errors.push(`ids.json: ${item.name} isn't a block; only blocks have ids`);
    if (item.pro && item.type !== "registry:block") errors.push(`${item.name}: only blocks can be Pro`);
    if (item.pro && item.files.length > 0)
      errors.push(`${item.name}: Pro blocks list no files here; their source lives in the private Pro registry`);
    if (!item.pro && item.files.length === 0) errors.push(`${item.name}: list at least one file`);
  }

  for (const meta of manifest.items) {
    if (meta.pro) {
      // Only the index entry: the CLI fetches the item from /r/pro/<name>.json with a license.
      const { files: _files, ...entry } = meta;
      const result = registryIndexEntrySchema.safeParse({
        ...entry,
        id: ids[meta.name],
        preview: `${manifest.homepage}/preview/${meta.name}`,
      });
      if (result.success) proEntries.push(result.data);
      else errors.push(`${meta.name}: ${z.prettifyError(result.error)}`);
      continue;
    }
    const item = compileItem(
      meta,
      { root: ROOT, homepage: manifest.homepage, id: ids[meta.name], ownerOf: (path) => itemByFile.get(path) },
      errors,
    );
    if (!item) continue;
    if (item.type === "registry:block") {
      try {
        const { example } = await readExample(join(ROOT, meta.files[0]!), exportName(item.name), ROOT);
        if (Object.keys(example).length > 0) item.example = example;
      } catch (err) {
        errors.push(`${item.name}: couldn't read its example props: ${(err as Error).message}`);
      }
    }
    items.push(addAstroFiles(item, errors));
  }

  if (errors.length > 0) {
    console.error(errors.map((e) => `✗ ${e}`).join("\n"));
    process.exit(1);
  }

  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(OUT_R_DIR, { recursive: true });

  for (const item of items) {
    writeFileSync(join(OUT_R_DIR, `${item.name}.json`), JSON.stringify(item, null, 2) + "\n", "utf-8");
    console.log(`✓ ${item.name} (${item.type})`);
  }

  const order = new Map(manifest.items.map((item, i) => [item.name, i]));
  const index = [
    ...items.map(({ files: _files, cssVars: _cssVars, example: _example, ...entry }) =>
      registryIndexEntrySchema.parse(entry),
    ),
    ...proEntries,
  ].sort((a, b) => order.get(a.name)! - order.get(b.name)!);
  writeFileSync(join(OUT_R_DIR, "index.json"), JSON.stringify(index, null, 2) + "\n", "utf-8");
  // The full map, retired items included, so the CLI can name an id that left the index.
  writeFileSync(join(OUT_R_DIR, "ids.json"), JSON.stringify(ids, null, 2) + "\n", "utf-8");
  writeFileSync(
    join(OUT_DIR, "wireframe.schema.json"),
    JSON.stringify(z.toJSONSchema(tensoConfigSchema, { io: "input" }), null, 2) + "\n",
    "utf-8",
  );

  if (retired.length > 0) console.log(`Retired ids: ${retired.map((name) => `${name} (${ids[name]})`).join(", ")}`);
  const pro =
    proEntries.length > 0
      ? ` and ${proEntries.length} Pro block${proEntries.length === 1 ? "" : "s"} in the index`
      : "";
  console.log(`\nRegistry built: ${items.length} items${pro} → packages/registry/dist/`);
}

await build();
