#!/usr/bin/env node
import { readFileSync } from "node:fs";
import path from "node:path";
import { Command } from "commander";
import { pcErr } from "./colors.js";
import { createCommand } from "./commands/create.js";
import { initCommand } from "./commands/init.js";
import { addCommand } from "./commands/add.js";
import { listCommand } from "./commands/list.js";
import { viewCommand } from "./commands/view.js";
import { diffCommand } from "./commands/diff.js";
import { addLayoutCommand, addPageCommand, presetCommand } from "./commands/page.js";
import { themeCreateCommand, themeDiffCommand, themeOptionsCommand, themeUseCommand } from "./commands/theme.js";
import { tensoCommand } from "./invocation.js";

// Works from both src/index.ts (dev) and dist/index.js (published): package.json is one level up.
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf-8")) as {
  version: string;
};

const program = new Command();

program
  .name("tenso")
  .description("tenso/ui: copy wireframe primitives and website blocks into your project")
  .version(version);

function collect(value: string, previous: string[]) {
  return [...previous, value];
}

program
  .command("create")
  .description(
    "Create a new project with Next.js, React Router, TanStack Start, Vite or Astro and set up tenso/ui in it",
  )
  .argument("[name]", "folder for the new project")
  .option(
    "--app <app>",
    "framework: next, react-router, tanstack (TanStack Start), vite or astro. Without it, you pick from a list",
  )
  .option(
    "--ui <ui>",
    "component library: react or astro. Defaults to astro (native components, experimental) in Astro and react in the rest",
  )
  .option("--pm <package-manager>", "pnpm, npm, yarn or bun. Defaults to the one running the CLI")
  .option(
    "--page <route=code>",
    "add a page from a preset code, e.g. --page /=j9wepu. Repeat for more pages",
    collect,
    [],
  )
  .option("--layout <code>", "layout code from the builder: the navbar and footer every page shares")
  .option("--theme <id>", "apply a theme by id instead of the neutral default")
  .option("--no-content", "write the pages' blocks bare, without their example content as props")
  .option("--no-example", "skip the example page with a navbar, hero and footer")
  .option("-y, --yes", "use the defaults without asking")
  .action(
    async (
      name: string | undefined,
      options: {
        app?: string;
        ui?: string;
        pm?: string;
        page: string[];
        layout?: string;
        theme?: string;
        content?: boolean;
        example?: boolean;
        yes?: boolean;
      },
    ) => {
      await createCommand(name, process.cwd(), { ...options, pages: options.page, packageManager: options.pm });
    },
  );

program
  .command("init")
  .description("Create wireframe.json and add the token layer to your global CSS")
  .option("--ui <ui>", "component library: react, or astro for native Astro components (experimental)")
  .option("-y, --yes", "use the defaults without asking")
  .action(async (options: { yes?: boolean; ui?: string }) => {
    await initCommand(process.cwd(), options);
  });

program
  .command("add")
  .description(
    "Add primitives and blocks from the registry, the shared layout with: add layout <code>, or a whole page with: add page <route> <code>",
  )
  .argument("[items...]", "item names, e.g. button hero-1. Leave empty to pick from a list")
  .option("--dry-run", "show what would be installed without writing files")
  .option("--overwrite", "overwrite existing files")
  .option("--skip-install", "don't install npm dependencies")
  .option("--no-content", "add page, add layout: write the blocks bare, without their example content as props")
  .option("--json", "add page, add layout: print the result as JSON")
  .option("-y, --yes", "never prompt: fail instead of opening the picker (for scripts and AI agents)")
  .addHelpText(
    "after",
    "\nLayout and pages:\n  tenso add layout KA5YQe         write the shared layout with its navbar and footer, once\n  tenso add page /pricing GpU5c2  install a preset's blocks and write the page, inside the layout if there is one",
  )
  .action(
    async (
      items: string[],
      options: {
        dryRun?: boolean;
        overwrite?: boolean;
        skipInstall?: boolean;
        content?: boolean;
        json?: boolean;
        yes?: boolean;
      },
    ) => {
      if (items[0] === "page") {
        const [, route, code, ...rest] = items;
        if (!route || !code || rest.length > 0) {
          throw new Error(`Usage: tenso add page <route> <code>, e.g. ${tensoCommand("add page /pricing GpU5c2")}`);
        }
        await addPageCommand(route, code, process.cwd(), options);
        return;
      }
      if (items[0] === "layout") {
        const [, code, ...rest] = items;
        if (!code || rest.length > 0) {
          throw new Error(`Usage: tenso add layout <code>, e.g. ${tensoCommand("add layout KA5YQe")}`);
        }
        await addLayoutCommand(code, process.cwd(), options);
        return;
      }
      // Both only mean something for a page or a layout; silently ignoring them would hide a typo'd command.
      if (options.json || options.content === false) {
        throw new Error(
          `${options.json ? "--json" : "--no-content"} only works with add page and add layout, e.g. ${tensoCommand("add page /pricing GpU5c2 --json")}`,
        );
      }
      await addCommand(items, process.cwd(), options);
    },
  );

program
  .command("preset")
  .description("Show the blocks in a page preset code without installing anything")
  .argument("<code>", "preset code, e.g. GpU5c2")
  .option("--json", "print JSON, for scripts and AI agents")
  .action(async (code: string, options: { json?: boolean }) => {
    await presetCommand(code, process.cwd(), options);
  });

program
  .command("list")
  .description("List the items available in the registry")
  .option("-t, --type <type>", "only one type: ui, block, lib, hook or component")
  .option("-r, --registry <namespace>", "registry namespace from wireframe.json", "@tenso-ui")
  .option("--json", "print JSON, for scripts and AI agents")
  .action(async (options: { type?: string; json?: boolean; registry?: string }) => {
    await listCommand(process.cwd(), options);
  });

program
  .command("view")
  .description("Show items from the registry without installing them: details, dependencies and source")
  .argument("<items...>", "item names, e.g. button hero-1")
  .option("--json", "print JSON, for scripts and AI agents")
  .action(async (items: string[], options: { json?: boolean }) => {
    await viewCommand(items, process.cwd(), options);
  });

program
  .command("diff")
  .description("Compare items in your project with the registry. Without names, checks every item you have")
  .argument("[items...]", "item names, e.g. button hero-1")
  .option("--json", "print JSON, for scripts and AI agents")
  .action(async (items: string[], options: { json?: boolean }) => {
    await diffCommand(items, process.cwd(), options);
  });

const theme = program.command("theme").description("Sync theme tokens (colors, fonts, radius, shadow, headings)");

theme
  .command("use")
  .description(
    "Apply a theme by id: updates your global CSS tokens and installs and imports its fonts, without touching components",
  )
  .argument("<id>", "theme id")
  .option("--skip-install", "write the font imports but don't install the font packages")
  .action(async (id: string, options: { skipInstall?: boolean }) => {
    await themeUseCommand(id, process.cwd(), { install: !options.skipInstall });
  });

theme
  .command("create")
  .description(
    'Build a theme from a style and options, print its id and apply it like "theme use". See "tenso theme options" for the values',
  )
  .option("-s, --style <name>", "style to start from, e.g. Modern or Care. Defaults to the neutral look")
  .option("--base <id>", "gray: auto (the gray that suits the color), gray, mauve, slate, sage, olive or sand")
  .option("--color <id>", 'theme color, e.g. blue, teal or a hex color like "#6e56cf"; "none" for gray only')
  .option("--body <font>", "font for text, e.g. inter")
  .option("--heading <font>", 'font for headings; "none" to use the body font')
  .option("--radius <id>", "none, small, medium, large or full")
  .option("--fields <id>", "outline, filled, soft or underline")
  .option("--heading-weight <id>", "semibold, medium or bold")
  .option("--heading-tracking <id>", "normal, tight or tighter")
  .option("--heading-scale <id>", "default, compact or large")
  .option("--shadow <id>", "none, small, medium or large")
  .option("--print", "only print the theme id, without touching the project")
  .option("--css", "only print the theme's CSS variables, without touching the project")
  .option("--json", "print JSON, for scripts and AI agents")
  .option("--skip-install", "write the font imports but don't install the font packages")
  .action(async ({ skipInstall, ...options }: Parameters<typeof themeCreateCommand>[1] & { skipInstall?: boolean }) => {
    await themeCreateCommand(process.cwd(), { ...options, install: !skipInstall });
  });

theme
  .command("options")
  .description("List the styles and every value theme create accepts")
  .option("--json", "print JSON, for scripts and AI agents")
  .action(async (options: { json?: boolean }) => {
    await themeOptionsCommand(options);
  });

theme
  .command("diff")
  .description("Show which variables and font imports would change when applying a theme, without writing anything")
  .argument("<id>", "theme id")
  .action(async (id: string) => {
    await themeDiffCommand(id, process.cwd());
  });

program
  .command("mcp")
  .description("Start a local MCP server over stdio so AI agents can search, view and add items")
  .option("--cwd <dir>", "project directory, if the editor starts the server somewhere else")
  .action(async (options: { cwd?: string }) => {
    const { mcpCommand } = await import("./commands/mcp.js");
    await mcpCommand(options.cwd ? path.resolve(options.cwd) : process.cwd(), { version });
  });

program.parseAsync().catch((err: Error) => {
  console.error(pcErr.red(`✗ ${err.message}`));
  process.exitCode = 1;
});
