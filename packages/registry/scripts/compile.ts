import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { registryItemSchema, registryItemTypeSchema, type RegistryItem } from "@tenso-ui/core";

/** "index" and "ids" are files next to the items, "pro" is the Pro route, "page" is `tenso add page`. */
export const RESERVED_NAMES = new Set(["index", "ids", "pro", "page"]);

export const manifestSchema = z.object({
  name: z.string(),
  homepage: z.string(),
  items: z.array(
    z.object({
      name: z.string().refine((name) => !RESERVED_NAMES.has(name), "this name is reserved"),
      type: registryItemTypeSchema,
      title: z.string(),
      description: z.string(),
      category: z.string(),
      version: z.string().optional(),
      /**
       * Pro blocks are listed here so the index, ids and presets know them,
       * but their source lives in the private Pro registry: no files here.
       */
      pro: z.boolean().optional(),
      dependencies: z.array(z.string()).default([]),
      registryDependencies: z.array(z.string()).default([]),
      files: z.array(z.string()).default([]),
    }),
  ),
});

export type ManifestItem = z.infer<typeof manifestSchema>["items"][number];

const TARGETS: [prefix: string, placeholder: string][] = [
  ["src/components/ui/", "{{ui}}/"],
  ["src/components/blocks/", "{{blocks}}/"],
  ["src/hooks/", "{{hooks}}/"],
  ["src/components/", "{{components}}/"],
];

const IMPORT_ALIASES: [from: string, to: string][] = [
  ["@/components/ui/", "{{ui}}/"],
  ["@/components/blocks/", "{{blocks}}/"],
  ["@/hooks/", "{{hooks}}/"],
  ["@/components/", "{{components}}/"],
];

const ALLOWED_PEERS = new Set(["react", "react-dom"]);

export function targetFor(path: string) {
  if (path === "src/lib/utils.ts") return "{{utils}}.ts";
  // Next to utils, wherever the project keeps it. A "{{lib}}" of its own would break CLIs already installed.
  if (path.startsWith("src/lib/")) return `{{utils}}/../${path.slice("src/lib/".length)}`;
  for (const [prefix, placeholder] of TARGETS) {
    if (path.startsWith(prefix)) return placeholder + path.slice(prefix.length);
  }
  throw new Error(
    `Don't know where "${path}" installs. Put it under src/components/ui, src/components/blocks, src/hooks or src/lib.`,
  );
}

function importsOf(source: string) {
  return [...source.matchAll(/(?:from|import)\s*["']([^"']+)["']/g)].map((m) => m[1]);
}

function packageName(specifier: string) {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

export function rewriteImports(source: string) {
  let out = source.replaceAll(`"@/lib/utils"`, `"{{utils}}"`);
  for (const [from, to] of IMPORT_ALIASES) out = out.replaceAll(`"${from}`, `"${to}`);
  return out;
}

/**
 * Turns one manifest entry into a registry item: reads its files from `root`,
 * rewrites "@/..." imports to placeholders and finds its registryDependencies
 * from those imports. `ownerOf` names the item that owns a source path (e.g.
 * "src/components/ui/button.tsx" → "button"). Problems go to `errors`.
 */
export function compileItem(
  meta: ManifestItem,
  options: { root: string; homepage: string; id: number | undefined; ownerOf: (path: string) => string | undefined },
  errors: string[],
): RegistryItem | null {
  const registryDependencies = new Set(meta.registryDependencies);
  const files = meta.files.map((path) => {
    const source = readFileSync(join(options.root, path), "utf-8");
    for (const specifier of importsOf(source)) {
      if (specifier.startsWith("@/lib/") && specifier !== "@/lib/utils") {
        errors.push(`${meta.name}: "${specifier}" can't be imported, since projects have no alias for its folder`);
      } else if (specifier.startsWith("@/")) {
        const local = specifier.slice(2);
        const owner = [".ts", ".tsx"].map((ext) => options.ownerOf(`src/${local}${ext}`)).find(Boolean);
        if (!owner) errors.push(`${meta.name}: "${specifier}" is not a registry file`);
        else if (owner !== meta.name) registryDependencies.add(owner);
      } else if (specifier.startsWith(".")) {
        errors.push(`${meta.name}: use "@/..." instead of the relative import "${specifier}"`);
      } else if (!ALLOWED_PEERS.has(packageName(specifier)) && !meta.dependencies.includes(packageName(specifier))) {
        errors.push(`${meta.name}: imports "${specifier}" but doesn't list it in "dependencies"`);
      }
    }
    return { path, content: rewriteImports(source), target: targetFor(path) };
  });

  const preview =
    meta.type === "registry:ui" || meta.type === "registry:block"
      ? `${options.homepage}/preview/${meta.name}`
      : undefined;
  const result = registryItemSchema.safeParse({
    ...meta,
    id: options.id,
    preview,
    registryDependencies: [...registryDependencies].sort(),
    files,
  });
  if (result.success) return result.data;
  errors.push(`${meta.name}: ${z.prettifyError(result.error)}`);
  return null;
}
