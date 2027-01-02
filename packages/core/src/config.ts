import { z } from "zod";

/**
 * Component language: which flavor of each registry item the CLI copies.
 * "react" and "astro" ship today; the rest are reserved so wireframe.json and
 * registry items won't need a new field when they arrive.
 */
export const uiSchema = z.enum(["react", "vue", "svelte", "solid", "astro"]);
export type Ui = z.infer<typeof uiSchema>;

/** Component languages the CLI can install today. */
export const SUPPORTED_UI: Ui[] = ["react", "astro"];

/**
 * App framework: where `tenso add page` writes pages and layouts.
 * "spa" is a single-page app with no file router (e.g. Vite + React).
 * "tanstack" is TanStack Router's file routes, with or without TanStack Start:
 * both place pages and layouts the same way.
 * More frameworks (nuxt, sveltekit, solid-start…) are added here when the
 * CLI gets an adapter for them.
 */
export const appSchema = z.enum(["next", "react-router", "astro", "spa", "tanstack"]);
export type App = z.infer<typeof appSchema>;

export const tailwindConfigSchema = z.object({
  /** Path to the CSS file that holds the @theme and token layers. */
  css: z.string(),
});
export type TailwindConfig = z.infer<typeof tailwindConfigSchema>;

export const aliasesSchema = z.object({
  components: z.string(),
  ui: z.string(),
  utils: z.string(),
  hooks: z.string().optional(),
  blocks: z.string().default("@/components/blocks"),
});
export type Aliases = z.infer<typeof aliasesSchema>;

export const tensoConfigSchema = z.object({
  $schema: z.string().optional(),
  /** Component language of the items to install. */
  ui: uiSchema.default("react"),
  /** App framework, used to place pages and layouts. Detected by `tenso init`. */
  app: appSchema.optional(),
  tailwind: tailwindConfigSchema,
  aliases: aliasesSchema,
  /**
   * Extra registries the CLI can resolve, e.g.
   * { "@acme": "https://ui.acme.com/r/{name}.json" }
   * Leaves room for compatibility with other registries such as shadcn's.
   */
  registries: z.record(z.string(), z.string()).default({
    "@tenso-ui": "https://ui.tenso.co/r/{name}.json",
  }),
});
export type TensoConfig = z.infer<typeof tensoConfigSchema>;

export function parseTensoConfig(json: unknown): TensoConfig {
  return tensoConfigSchema.parse(json);
}
