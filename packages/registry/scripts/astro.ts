import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { RegistryFile, RegistryItem } from "@tenso-ui/core";
import { rewriteImports, targetFor } from "./compile.js";

/** The native Astro source, with the same item names as this package. */
const ASTRO_ROOT = fileURLToPath(new URL("../../astro/", import.meta.url));

const FOLDERS: Partial<Record<RegistryItem["type"], string>> = {
  "registry:ui": "src/components/ui/",
  "registry:block": "src/components/blocks/",
  "registry:lib": "src/lib/",
};

/** An item is one `<name>.astro`, or a folder with an index.ts when it has several parts. */
function astroFiles(item: RegistryItem) {
  const base = `${FOLDERS[item.type]}${item.name}`;
  if (existsSync(join(ASTRO_ROOT, `${base}.astro`))) return [`${base}.astro`];
  if (!existsSync(join(ASTRO_ROOT, base))) return [];
  return readdirSync(join(ASTRO_ROOT, base))
    .sort()
    .map((file) => `${base}/${file}`);
}

/**
 * Adds the Astro version of an item next to its React files. Both share `registryDependencies`, so the Astro version
 * can only import items the React one does too.
 */
export function addAstroFiles(item: RegistryItem, errors: string[]): RegistryItem {
  // utils is the same file in every language.
  if (item.name === "utils") return { ...item, ui: ["react", "astro"] };
  const files = astroFiles(item).map((path): RegistryFile => {
    const source = readFileSync(join(ASTRO_ROOT, path), "utf-8");
    for (const [, specifier] of source.matchAll(/^\s*(?:import|export)\b[^;"]*"([^"]+)";/gm)) {
      const name = /^@\/components\/(?:ui|blocks)\/([\w-]+)(?:\.astro)?$/.exec(specifier!)?.[1];
      if (
        name
          ? !item.registryDependencies.includes(name)
          : !/^(@\/lib\/utils|\.\/[\w.-]+|astro\/types)$/.test(specifier!)
      )
        errors.push(`${path}: can't import "${specifier}", which the React version doesn't use`);
    }
    return { path, content: rewriteImports(source), target: targetFor(path), ui: "astro" };
  });
  if (files.length === 0) {
    errors.push(`${item.name}: has no Astro version in packages/astro`);
    return item;
  }
  return {
    ...item,
    ui: ["react", "astro"],
    files: [...item.files.map((file): RegistryFile => ({ ...file, ui: "react" })), ...files],
  };
}
