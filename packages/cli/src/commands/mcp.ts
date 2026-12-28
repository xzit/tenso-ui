import path from "node:path";
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import type { RegistryIndexEntry, TensoConfig } from "@tenso-ui/core";
import { tryAliasToFsPath, configExists, getConfigPath, loadConfig, loadConfigOrDefault } from "../config.js";
import { hasProAccess } from "../auth.js";
import { filesForUi, resolveContentPlaceholders } from "../installer.js";
import { planAdd, relativeToInstall, runAdd } from "../operations/add.js";
import { planLayout, planPage, resolvePreset, runLayout, runPage } from "../operations/page.js";
import { ITEM_TYPES } from "./list.js";
import { layoutPlanJson, layoutResultJson, pagePlanJson, pageResultJson } from "./page.js";
import { detectPackageManager } from "../package-manager.js";
import { planTheme, runTheme } from "../operations/theme.js";
import { resolveTheme, themeUrl } from "../theme-client.js";
import { buildTheme, decodeThemeId, themeCss, themeFromId, themeOptions } from "@tenso-ui/core";
import {
  DEFAULT_NAMESPACE,
  fetchProItemNames,
  fetchRegistryIndex,
  fetchRegistryItem,
  proLockedMessage,
} from "../registry-client.js";
import { tensoCommand } from "../invocation.js";

const INSTRUCTIONS = `tenso/ui copies wireframe primitives (button, card, dialog...) and website blocks (navbar, hero, pricing, footer...) into the user's project as source code they own.
Typical flow: call get_project_config to check the project is set up, search_items or list_items to find what fits, view_item to read an item's source, then add_items to write it into the project.
Blocks are installed under the "blocks" alias and primitives under the "ui" alias; add_items resolves dependencies automatically. When get_project_config says ui is "astro", components are native .astro files: import a block as a default import from its .astro file, pass logo, media and icons as named slots, and never add client: directives. Pro items the user has no license for come back under "locked".
Whole pages come as preset codes (sqids such as "GpU5c2") from the tenso/ui page builder: view_preset shows the blocks in a code, add_page installs them and writes the page file for a route (e.g. "/pricing"). The builder gives a separate layout code for the navbar and footer every page shares: add_layout writes the shared layout file once, and every page added after it renders inside it. A project only needs one layout, and may already have its own: only call add_layout when the user wants tenso's.
Themes set the look of everything at once (gray, theme color, fonts, corners, field style, heading weight, spacing and size, shadows) by writing CSS variables, never by editing components. To design one, call list_theme_options, pick a style that suits the site as a starting point and override what the user asked for, then apply_theme (dryRun first if you want to see the changes). A brand color goes in as a hex theme color (color: "#6e56cf") and gets its scale from Radix's custom palette generator. Each theme has an id the user can open at the url apply_theme returns, or pass to "${tensoCommand("theme use")}". get_theme_css returns a theme's CSS variables without touching the project.
If get_project_config says the project isn't configured, ask the user to run "${tensoCommand("init")}" in the project first.`;

const cwdInput = z
  .string()
  .optional()
  .describe(
    "Project directory, absolute or relative to where the server runs. Defaults to the server's working directory.",
  );

function json(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] };
}

// Errors come from logic shared with the CLI and name its flags; an agent sets the tool's parameters instead.
const FLAG_PARAMS: [RegExp, string][] = [
  [/--overwrite\b/g, "overwrite: true"],
  [/--dry-run\b/g, "dryRun: true"],
  [/--no-content\b/g, "content: false"],
  [/--skip-install\b/g, "skipInstall: true"],
];

/**
 * A tool error, with CLI flags in the message renamed to the tool parameters that set them. Flags inside a
 * quoted command ("tenso add layout … --overwrite") stay: that is a command for the user to run.
 */
export function toolError(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  const text = message
    .split('"')
    .map((part, i) => (i % 2 === 1 ? part : FLAG_PARAMS.reduce((out, [flag, param]) => out.replace(flag, param), part)))
    .join('"');
  return { content: [{ type: "text" as const, text }], isError: true };
}

/** Index entries trimmed to what an agent needs to choose an item. */
function summarize(entry: RegistryIndexEntry) {
  return {
    name: entry.name,
    type: entry.type.replace("registry:", ""),
    title: entry.title,
    description: entry.description,
    category: entry.category,
    id: entry.id,
    pro: entry.pro,
    registryDependencies: entry.registryDependencies,
    dependencies: entry.dependencies,
  };
}

/** Scores an entry against the query words: name and category weigh more than prose. */
function score(entry: RegistryIndexEntry, words: string[]): number {
  const name = entry.name.toLowerCase();
  const category = (entry.category ?? "").toLowerCase();
  const text = `${entry.title ?? ""} ${entry.description ?? ""}`.toLowerCase();
  let total = 0;
  for (const word of words) {
    if (name === word) total += 10;
    else if (name.includes(word)) total += 5;
    if (category === word) total += 4;
    else if (category.includes(word)) total += 2;
    if (text.includes(word)) total += 1;
  }
  return total;
}

export function searchIndex(index: RegistryIndexEntry[], query: string, limit = 10) {
  const words = query
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean);
  return index
    .map((entry) => ({ entry, score: score(entry, words) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name))
    .slice(0, limit)
    .map(({ entry }) => summarize(entry));
}

function resolvedAliases(config: TensoConfig, cwd: string) {
  return Object.fromEntries(
    Object.entries(config.aliases)
      .filter((entry): entry is [string, string] => typeof entry[1] === "string")
      .map(([key, alias]) => [key, { alias, path: tryAliasToFsPath(alias, cwd) }]),
  );
}

export function createMcpServer(opts: { cwd: string; version: string }) {
  const resolveCwd = (cwd?: string) => (cwd ? path.resolve(opts.cwd, cwd) : opts.cwd);
  const server = new McpServer({ name: "tenso-ui", version: opts.version }, { instructions: INSTRUCTIONS });

  server.registerTool(
    "get_project_config",
    {
      title: "Get project config",
      description:
        "Reads the project's wireframe.json: component language (ui), app framework (app), CSS file, import aliases with the folders they map to and the package manager. Tells you when the project isn't set up yet.",
      inputSchema: z.object({ cwd: cwdInput }),
      annotations: { readOnlyHint: true },
    },
    async ({ cwd }) => {
      try {
        const projectCwd = resolveCwd(cwd);
        if (!configExists(projectCwd)) {
          return json({
            configured: false,
            cwd: projectCwd,
            hint: `No wireframe.json here. Ask the user to run "${tensoCommand("init")}" in the project, or pass the project folder as cwd.`,
          });
        }
        const config = loadConfig(projectCwd);
        return json({
          configured: true,
          cwd: projectCwd,
          configPath: getConfigPath(projectCwd),
          packageManager: detectPackageManager(projectCwd),
          ui: config.ui,
          app: config.app,
          css: config.tailwind.css,
          aliases: resolvedAliases(config, projectCwd),
          registries: Object.keys(config.registries),
        });
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    "list_items",
    {
      title: "List registry items",
      description:
        "Lists every item in the registry: primitives (type ui), blocks (type block) and utilities (type lib). Filter by type to keep the answer short.",
      inputSchema: z.object({
        type: z.enum(ITEM_TYPES).optional().describe("Only items of this type."),
        category: z.string().optional().describe('Only items of this category, e.g. "hero", "pricing" or "forms".'),
        registry: z
          .string()
          .optional()
          .describe(`Registry namespace from wireframe.json. Defaults to "${DEFAULT_NAMESPACE}".`),
        cwd: cwdInput,
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ type, category, registry, cwd }) => {
      try {
        const projectCwd = resolveCwd(cwd);
        const config = loadConfigOrDefault(projectCwd);
        const index = await fetchRegistryIndex(config, registry ?? DEFAULT_NAMESPACE);
        const items = index
          .filter((entry) => !type || entry.type === `registry:${type}`)
          .filter((entry) => !category || entry.category === category)
          .map(summarize);
        return json({ count: items.length, items });
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    "search_items",
    {
      title: "Search registry items",
      description:
        'Finds items by name, category, title or description, best match first. Use plain words, e.g. "pricing table", "hero with image" or "contact form".',
      inputSchema: z.object({
        query: z.string().min(1).describe("Words to look for."),
        type: z.enum(ITEM_TYPES).optional().describe("Only items of this type."),
        limit: z.number().int().min(1).max(50).optional().describe("Most results to return. Defaults to 10."),
        cwd: cwdInput,
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ query, type, limit, cwd }) => {
      try {
        const projectCwd = resolveCwd(cwd);
        const config = loadConfigOrDefault(projectCwd);
        const index = (await fetchRegistryIndex(config)).filter((entry) => !type || entry.type === `registry:${type}`);
        const items = searchIndex(index, query, limit ?? 10);
        return json({ count: items.length, items });
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    "view_item",
    {
      title: "View registry items",
      description:
        "Returns items without installing them: metadata, registry and npm dependencies, and the source of every file with import aliases resolved for this project.",
      inputSchema: z.object({
        names: z.array(z.string()).min(1).max(10).describe('Item names, e.g. ["hero-1"] or ["@acme/navbar-1"].'),
        cwd: cwdInput,
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ names, cwd }) => {
      try {
        const projectCwd = resolveCwd(cwd);
        const config = loadConfigOrDefault(projectCwd);
        const pro = await fetchProItemNames(config);
        const items = [];
        for (const name of names) {
          if (pro.has(name) && !hasProAccess()) throw new Error(proLockedMessage(name));
          const item = await fetchRegistryItem(name, config, { pro: pro.has(name) });
          items.push({
            ...item,
            files: filesForUi(item, config).map((file) => ({
              target: resolveContentPlaceholders(file.target, config),
              content: resolveContentPlaceholders(file.content, config),
            })),
          });
        }
        return json({ items });
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    "add_items",
    {
      title: "Add items to the project",
      description:
        "Writes items into the project, with the primitives and utilities they depend on, and installs their npm packages. Existing files are kept unless overwrite is true, which replaces only the items named in names: their dependencies are always kept. Use dryRun first to see which files would be written.",
      inputSchema: z.object({
        names: z.array(z.string()).min(1).describe('Item names, e.g. ["navbar-1", "hero-2", "footer-1"].'),
        overwrite: z
          .boolean()
          .optional()
          .describe(
            "Replace the files of the named items that already exist; dependencies are kept. Defaults to false.",
          ),
        dryRun: z.boolean().optional().describe("Only report what would be written. Defaults to false."),
        skipInstall: z.boolean().optional().describe("Don't install npm packages, only list them. Defaults to false."),
        cwd: cwdInput,
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    },
    async ({ names, overwrite, dryRun, skipInstall, cwd }) => {
      try {
        const projectCwd = resolveCwd(cwd);
        if (!configExists(projectCwd)) {
          return toolError(
            new Error(`No wireframe.json in ${projectCwd}. Ask the user to run "${tensoCommand("init")}" there first.`),
          );
        }
        if (dryRun) {
          const plan = await planAdd(names, projectCwd);
          return json({
            dryRun: true,
            installCwd: plan.installCwd,
            items: plan.items.map((item) => ({
              name: item.name,
              files: item.files.map((file) => relativeToInstall(plan, plan.targetPaths.get(file.target)!)),
              existing: item.files
                .map((file) => plan.targetPaths.get(file.target)!)
                .filter((target) => plan.existing.has(target))
                .map((target) => relativeToInstall(plan, target)),
            })),
            addedDependencies: plan.addedDependencies,
            locked: plan.locked,
            npmDependencies: plan.npmDependencies,
            hints: plan.hints,
          });
        }
        const result = await runAdd(names, projectCwd, { overwrite, skipInstall, quiet: true });
        const { plan } = result;
        return json({
          installCwd: plan.installCwd,
          items: result.items.map((item) => ({
            name: item.name,
            written: item.writtenFiles.map((file) => relativeToInstall(plan, file)),
            skipped: item.skippedFiles.map((file) => relativeToInstall(plan, file)),
          })),
          addedDependencies: plan.addedDependencies,
          locked: plan.locked,
          npm: result.npm,
          hints: plan.hints,
        });
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    "view_preset",
    {
      title: "View a page preset",
      description:
        'Decodes a page preset code (e.g. "GpU5c2") into its blocks, in page order, without installing anything. Reports Pro blocks and ids that are no longer in the registry.',
      inputSchema: z.object({
        code: z.string().min(1).describe("Preset code from the tenso/ui page builder."),
        cwd: cwdInput,
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ code, cwd }) => {
      try {
        const projectCwd = resolveCwd(cwd);
        const config = loadConfigOrDefault(projectCwd);
        return json(await resolvePreset(code, config));
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    "add_layout",
    {
      title: "Add the shared layout",
      description:
        "Installs the navbar and footer of a layout code and writes the shared layout file every page renders inside (a route group layout in Next.js, a layout route in React Router, a pathless layout route in TanStack, a layout component in Astro and single-page apps). Call it before add_page: pages added earlier render outside it, and come back under outside. Never edits the user's router or root layout: when routes must be wrapped by hand, the answer has the lines under hints. An existing layout file is kept, and nothing installed, unless overwrite is true. Use dryRun first to see the files.",
      inputSchema: z.object({
        code: z.string().min(1).describe("Layout code from the tenso/ui page builder: one navbar and one footer."),
        content: z
          .boolean()
          .optional()
          .describe(
            "Write the navbar's and footer's example content as props in the layout. Defaults to true; false writes bare tags.",
          ),
        overwrite: z
          .boolean()
          .optional()
          .describe(
            "Replace the layout file if it exists, to change the navbar and footer. Components already in the project are kept. Defaults to false.",
          ),
        dryRun: z.boolean().optional().describe("Only report what would be written. Defaults to false."),
        skipInstall: z.boolean().optional().describe("Don't install npm packages, only list them. Defaults to false."),
        cwd: cwdInput,
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    },
    async ({ code, content, overwrite, dryRun, skipInstall, cwd }) => {
      try {
        const projectCwd = resolveCwd(cwd);
        if (!configExists(projectCwd)) {
          return toolError(
            new Error(`No wireframe.json in ${projectCwd}. Ask the user to run "${tensoCommand("init")}" there first.`),
          );
        }
        if (dryRun) {
          return json({ dryRun: true, ...layoutPlanJson(await planLayout(code, projectCwd, { content, overwrite })) });
        }
        return json(
          layoutResultJson(await runLayout(code, projectCwd, { content, overwrite, skipInstall, quiet: true })),
        );
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    "add_page",
    {
      title: "Add a page from a preset",
      description:
        "Installs the blocks of a page preset code and writes the page for a route (Next.js app router page, React Router route module, TanStack file route, Astro page, or a page component in a single-page app). When the project has the shared layout (add_layout), the page renders inside it and leaves out its own navbar and footer. Never edits the user's router or root layout: when a route must be registered by hand, the answer has the line under hints. An existing page file stops the call with an error unless overwrite is true; blocks and primitives already in the project are always kept (add_items with overwrite replaces them). Pro blocks without a license come back under locked and are left out of the page. Use dryRun first to see the files.",
      inputSchema: z.object({
        route: z.string().describe('Page route, e.g. "/" or "/pricing". Static segments only.'),
        code: z.string().min(1).describe("Preset code from the tenso/ui page builder."),
        content: z
          .boolean()
          .optional()
          .describe(
            "Write each block's example content (text, links, lists) as props in the page, so it is edited there. Defaults to true; false writes bare <Block /> tags that show the same sample content.",
          ),
        overwrite: z
          .boolean()
          .optional()
          .describe(
            "Replace the page file if it exists. Components already in the project are kept. Defaults to false.",
          ),
        dryRun: z.boolean().optional().describe("Only report what would be written. Defaults to false."),
        skipInstall: z.boolean().optional().describe("Don't install npm packages, only list them. Defaults to false."),
        cwd: cwdInput,
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    },
    async ({ route, code, content, overwrite, dryRun, skipInstall, cwd }) => {
      try {
        const projectCwd = resolveCwd(cwd);
        if (!configExists(projectCwd)) {
          return toolError(
            new Error(`No wireframe.json in ${projectCwd}. Ask the user to run "${tensoCommand("init")}" there first.`),
          );
        }
        if (dryRun) {
          return json({
            dryRun: true,
            ...pagePlanJson(await planPage(route, code, projectCwd, { content, overwrite, dryRun: true })),
          });
        }
        return json(
          pageResultJson(await runPage(route, code, projectCwd, { content, overwrite, skipInstall, quiet: true })),
        );
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    "list_theme_options",
    {
      title: "List theme options",
      description:
        "Lists the styles (named starting points, each with what kind of site it suits and its picks) and every value a theme option accepts: bases (grays), colors (with the gray auto picks for each), fonts (by category: sans, display for headings, serif, mono), radii, field styles, heading weight, tracking and scale, and shadows, plus the default of each option and how a hex theme color works (customColors).",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true },
    },
    async () => json(themeOptions()),
  );

  server.registerTool(
    "get_theme_css",
    {
      title: "Get a theme's CSS",
      description:
        "Returns the CSS variables of a theme (light and dark blocks, plus font imports) without touching the project: what apply_theme would write. Pass a theme id, or a style and picks as in apply_theme, hex colors included.",
      inputSchema: z.object({
        id: z.string().min(1).optional().describe("Theme id. Leave out to build one from picks."),
        style: z.string().optional(),
        base: z.string().optional(),
        color: z.string().optional(),
        body: z.string().optional(),
        heading: z.string().optional(),
        radius: z.string().optional(),
        fields: z.string().optional(),
        headingWeight: z.string().optional(),
        headingTracking: z.string().optional(),
        headingScale: z.string().optional(),
        shadow: z.string().optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ id, ...picks }) => {
      try {
        const hasPicks = Object.values(picks).some((value) => value !== undefined);
        if (id && hasPicks) return toolError(new Error("Pass either a theme id or picks, not both."));
        const theme = id ? resolveTheme(id) : themeFromId(buildTheme(picks).id);
        return json({
          id: theme.id,
          selection: decodeThemeId(theme.id),
          url: themeUrl(theme.id),
          css: themeCss(theme),
        });
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    "apply_theme",
    {
      title: "Apply a theme",
      description:
        "Applies a theme to the project's global CSS: color, font, radius, field, heading and shadow variables, plus the Fontsource imports, which it installs. Components are left alone. Pass a theme id, or a style and the options to change (values from list_theme_options; \"none\" as color or heading drops the style's). Returns the theme id, the url to open it in the theme editor and every variable that changed. Use dryRun first to see the changes without writing.",
      inputSchema: z.object({
        id: z.string().min(1).optional().describe("Theme id from the theme editor. Leave out to build one from picks."),
        style: z
          .string()
          .optional()
          .describe('Style to start from, e.g. "Modern" or "Care". Defaults to the neutral look.'),
        base: z.string().optional().describe('Gray: "auto" takes the gray that suits the color.'),
        color: z
          .string()
          .optional()
          .describe(
            'Theme color, e.g. "blue" or a hex color like "#6e56cf" (it becomes step 9); "none" for gray only.',
          ),
        body: z.string().optional().describe("Font id for text."),
        heading: z.string().optional().describe('Font id for headings; "none" to use the body font.'),
        radius: z.string().optional(),
        fields: z.string().optional().describe("How inputs, selects and textareas look."),
        headingWeight: z.string().optional(),
        headingTracking: z.string().optional(),
        headingScale: z.string().optional(),
        shadow: z.string().optional(),
        dryRun: z.boolean().optional().describe("Only report what would change. Defaults to false."),
        skipInstall: z
          .boolean()
          .optional()
          .describe("Don't install the font packages, only list them. Defaults to false."),
        cwd: cwdInput,
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    async ({ id, dryRun, skipInstall, cwd, ...picks }) => {
      try {
        const projectCwd = resolveCwd(cwd);
        if (!configExists(projectCwd)) {
          return toolError(
            new Error(`No wireframe.json in ${projectCwd}. Ask the user to run "${tensoCommand("init")}" there first.`),
          );
        }
        const hasPicks = Object.values(picks).some((value) => value !== undefined);
        if (id && hasPicks) return toolError(new Error("Pass either a theme id or picks, not both."));
        const theme = id ? resolveTheme(id) : themeFromId(buildTheme(picks).id);
        const summary = { id: theme.id, selection: decodeThemeId(theme.id), url: themeUrl(theme.id) };
        if (dryRun) {
          const plan = planTheme(projectCwd, theme);
          return json({
            dryRun: true,
            ...summary,
            css: plan.css,
            light: plan.light,
            dark: plan.dark,
            fonts: { packages: plan.fonts.packages, added: plan.fonts.added, removed: plan.fonts.removed },
          });
        }
        const { plan, install } = runTheme(projectCwd, theme, { install: !skipInstall, quiet: true });
        return json({
          ...summary,
          css: plan.css,
          light: plan.light,
          dark: plan.dark,
          fonts: { packages: plan.fonts.packages, added: plan.fonts.added, removed: plan.fonts.removed },
          install,
        });
      } catch (err) {
        return toolError(err);
      }
    },
  );

  return server;
}

/**
 * Serves the tools over stdio. Stdout carries JSON-RPC only, so any stray
 * console.log is sent to stderr while the server runs.
 */
export async function mcpCommand(cwd: string, opts: { version: string }) {
  console.log = (...args: unknown[]) => console.error(...args);
  const server = createMcpServer({ cwd, version: opts.version });
  await server.connect(new StdioServerTransport());
}
