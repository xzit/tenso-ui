/**
 * Builds the items of a Pro registry: a folder (normally a private repo) with
 * its own registry.json and the source of the blocks that public registry.json
 * lists with `pro: true`. Writes one <name>.json per item, the same shape the
 * public build writes to dist/r, for the /r/pro/<name>.json route to serve.
 *
 *   pnpm --filter @tenso-ui/registry build:pro <source-dir> [--out <dir>]
 *
 * The output defaults to <source-dir>/dist. Title, description, category and
 * id come from the public registry.json and ids.json, so the two never drift.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import type { RegistryItem } from "@tenso-ui/core";
import { compileItem, manifestSchema } from "./compile.js";

const PUBLIC_ROOT = fileURLToPath(new URL("..", import.meta.url));

const proManifestSchema = z.object({
  items: z.array(
    z.object({
      name: z.string(),
      dependencies: z.array(z.string()).default([]),
      registryDependencies: z.array(z.string()).default([]),
      files: z.array(z.string()).min(1),
    }),
  ),
});

function parseArgs(argv: string[]) {
  const args = [...argv];
  const outFlag = args.indexOf("--out");
  const out = outFlag === -1 ? undefined : args.splice(outFlag, 2)[1];
  const [source] = args;
  if (!source) {
    console.error("Usage: build-pro <source-dir> [--out <dir>]");
    process.exit(1);
  }
  // pnpm --filter runs scripts in this package, so relative paths start where the command was typed.
  const cwd = process.env.INIT_CWD ?? process.cwd();
  const root = resolve(cwd, source);
  return { root, out: out ? resolve(cwd, out) : join(root, "dist") };
}

function build() {
  const { root, out } = parseArgs(process.argv.slice(2));
  const publicManifest = manifestSchema.parse(JSON.parse(readFileSync(join(PUBLIC_ROOT, "registry.json"), "utf-8")));
  const ids = z.record(z.string(), z.number()).parse(JSON.parse(readFileSync(join(PUBLIC_ROOT, "ids.json"), "utf-8")));
  const proManifest = proManifestSchema.parse(JSON.parse(readFileSync(join(root, "registry.json"), "utf-8")));

  const publicByName = new Map(publicManifest.items.map((item) => [item.name, item]));
  const publicFiles = new Map(publicManifest.items.flatMap((item) => item.files.map((file) => [file, item.name])));
  const proFiles = new Map(proManifest.items.flatMap((item) => item.files.map((file) => [file, item.name])));
  const ownerOf = (path: string) => proFiles.get(path) ?? publicFiles.get(path);

  const errors: string[] = [];
  const items: RegistryItem[] = [];
  for (const source of proManifest.items) {
    const listed = publicByName.get(source.name);
    if (!listed?.pro) {
      errors.push(`${source.name}: add it to packages/registry/registry.json with "pro": true first`);
      continue;
    }
    for (const file of source.files) {
      if (publicFiles.has(file)) errors.push(`${source.name}: "${file}" is a public registry file`);
    }
    const item = compileItem(
      { ...listed, ...source, pro: true },
      { root, homepage: publicManifest.homepage, id: ids[source.name], ownerOf },
      errors,
    );
    if (item) items.push(item);
  }

  if (errors.length > 0) {
    console.error(errors.map((e) => `✗ ${e}`).join("\n"));
    process.exit(1);
  }

  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const item of items) {
    writeFileSync(join(out, `${item.name}.json`), JSON.stringify(item, null, 2) + "\n", "utf-8");
    console.log(`✓ ${item.name} (${item.type})`);
  }

  const built = new Set(items.map((item) => item.name));
  const missing = publicManifest.items.filter((item) => item.pro && !built.has(item.name)).map((item) => item.name);
  if (missing.length > 0) console.warn(`No source here for the Pro blocks ${missing.join(", ")}: they answer 404.`);
  console.log(
    `\nPro registry built: ${items.length} item${items.length === 1 ? "" : "s"} → ${relative(process.cwd(), out) || "."}`,
  );
}

build();
