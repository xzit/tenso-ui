import { z } from "zod";
import { uiSchema } from "./config.js";

/**
 * "registry:ui": primitive (button, card), installed under the `ui` alias.
 * "registry:block": website block (hero, footer), installed under the `blocks` alias.
 * "registry:lib" / "registry:hook": shared utilities and hooks. Nothing uses "registry:hook" yet;
 * it's listed so a CLI already installed can read hook items added later.
 * "registry:component" stays for compatibility with third-party registries.
 */
export const registryItemTypeSchema = z.enum([
  "registry:ui",
  "registry:block",
  "registry:component",
  "registry:hook",
  "registry:lib",
]);
export type RegistryItemType = z.infer<typeof registryItemTypeSchema>;

export const registryFileSchema = z.object({
  /** File path inside the registry source package. */
  path: z.string(),
  /** File content, embedded at build time. */
  content: z.string(),
  /** Path relative to the user's project, with placeholders such as {{ui}}/button.tsx. */
  target: z.string(),
  /**
   * Component language this file belongs to. Files without it are shared by
   * every language (e.g. a CSS file). Lets one item ship React, Vue or
   * Astro versions side by side later.
   */
  ui: uiSchema.optional(),
});
export type RegistryFile = z.infer<typeof registryFileSchema>;

const itemMetaShape = {
  name: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "use kebab-case"),
  type: registryItemTypeSchema,
  title: z.string().optional(),
  description: z.string().optional(),
  /** Catalog group: "forms", "layout", "navbar", "hero", "features", "blog-list", "blog-post", "footer"... */
  category: z.string().optional(),
  version: z.string().default("0.1.0"),
  /** URL of a live preview page, when the registry has one. */
  preview: z.string().optional(),
  /**
   * Stable number of a block, used by page presets (sqids). Assigned once in
   * packages/registry/ids.json and never changed or reused. Only blocks have one.
   */
  id: z.number().int().positive().optional(),
  /**
   * Pro items are not in the public registry: they are served from an
   * auth-gated route (`/r/pro/<name>.json`) to accounts with a license.
   */
  pro: z.boolean().default(false),
  /** Component languages the item has files for. */
  ui: z.array(uiSchema).default(["react"]),
};

/** A value plain JSON can hold. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export const jsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(jsonValueSchema),
    z.record(z.string(), jsonValueSchema),
  ]),
);

/**
 * Example content of a block: its props as plain data, the same values the
 * block shows when they are left out. Generated pages write them out as
 * props so the content is edited in the page. Props that hold elements
 * (media, icons, logos, rich text) aren't here: they keep the block's default.
 * Prop names are the same in every framework a block ships for.
 */
export const registryExampleSchema = z.record(z.string(), jsonValueSchema);
export type RegistryExample = z.infer<typeof registryExampleSchema>;

export const registryItemSchema = z.object({
  ...itemMetaShape,
  /** npm packages the item needs (ideally none). */
  dependencies: z.array(z.string()).default([]),
  /** Other registry items installed automatically before this one. */
  registryDependencies: z.array(z.string()).default([]),
  files: z.array(registryFileSchema).min(1),
  /** CSS variables the item needs, injected into the global CSS when missing. */
  cssVars: z
    .object({
      light: z.record(z.string(), z.string()).optional(),
      dark: z.record(z.string(), z.string()).optional(),
    })
    .optional(),
  /** Blocks only: example props for generated pages. */
  example: registryExampleSchema.optional(),
});
export type RegistryItem = z.infer<typeof registryItemSchema>;

/** Lightweight index that `tenso list` and the site read without fetching each item. */
export const registryIndexEntrySchema = z.object({
  ...itemMetaShape,
  dependencies: z.array(z.string()).default([]),
  registryDependencies: z.array(z.string()).default([]),
});
export type RegistryIndexEntry = z.infer<typeof registryIndexEntrySchema>;

export const registryIndexSchema = z.array(registryIndexEntrySchema);

export function parseRegistryItem(json: unknown): RegistryItem {
  return registryItemSchema.parse(json);
}

export function parseRegistryIndex(json: unknown): RegistryIndexEntry[] {
  return registryIndexSchema.parse(json);
}
