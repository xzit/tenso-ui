import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import prompts from "prompts";
import { pc } from "../colors.js";
import { SUPPORTED_UI, TOKEN_LAYER_ANCHOR, tokenLayerCss, type App, type TensoConfig, type Ui } from "@tenso-ui/core";
import {
  aliasSetupHint,
  CONFIG_FILENAME,
  configExists,
  tryAliasToFsPath,
  getConfigPath,
  loadConfig,
  saveConfig,
} from "../config.js";
import { detectPackageManager, type PackageManager } from "../package-manager.js";
import { detectAliasPrefix, readProjectPaths } from "../project-paths.js";
import { tensoCommand } from "../invocation.js";

function defaultCssPath(cwd: string, app: string) {
  if (app === "astro") return "src/styles/global.css";
  if (app === "spa") return "src/index.css";
  if (app === "tanstack") return "src/styles.css";
  if (app === "react-router") return "app/app.css";
  return existsSync(path.join(cwd, "src/app")) ? "src/app/globals.css" : "app/globals.css";
}

function readDeps(cwd: string): Record<string, string> {
  const file = path.join(cwd, "package.json");
  // No package.json: nothing to detect.
  if (!existsSync(file)) return {};
  try {
    const pkg = JSON.parse(readFileSync(file, "utf-8"));
    return { ...pkg.dependencies, ...pkg.devDependencies };
  } catch {
    // Guessing the framework from a broken file would write the wrong paths.
    throw new Error(
      `package.json in ${cwd} isn't valid JSON, so the framework can't be detected. Fix it and try again.`,
    );
  }
}

/**
 * Guesses the app framework from package.json, defaulting to Next.js.
 * Vite alone means a single-page app: React Router, Astro and others also
 * build with Vite, so they are checked first.
 */
export function detectApp(cwd: string): App {
  const deps = readDeps(cwd);
  if (deps.next) return "next";
  if (deps.astro) return "astro";
  if (deps["@react-router/dev"]) return "react-router";
  // Before vite: TanStack Start and TanStack Router's file routes are Vite projects with a file router.
  if (deps["@tanstack/react-start"] || deps["@tanstack/router-plugin"]) return "tanstack";
  if (deps.vite) return "spa";
  return "next";
}

/**
 * Guesses the component language from package.json, defaulting to React. An Astro project with React keeps React:
 * `init --ui astro` picks native components there.
 */
export function detectUi(cwd: string): Ui {
  const deps = readDeps(cwd);
  if (deps.react) return "react";
  if (deps.astro) return "astro";
  if (deps.vue) return "vue";
  if (deps.svelte) return "svelte";
  if (deps["solid-js"]) return "solid";
  return "react";
}

/** Checks --ui: a language the CLI installs, and native Astro only in an Astro project. */
function parseUi(value: string, app: App): Ui {
  if (!SUPPORTED_UI.includes(value as Ui)) {
    throw new Error(`Unknown ui "${value}". Use one of: ${SUPPORTED_UI.join(", ")}.`);
  }
  if (value === "astro" && app !== "astro") throw new Error("--ui astro needs an Astro project.");
  return value as Ui;
}

export async function initCommand(cwd: string, opts: { yes?: boolean; nextHint?: boolean; ui?: string } = {}) {
  if (configExists(cwd)) {
    // A second run repairs the CSS (moved, deleted or without the token layer) instead of doing nothing,
    // so "Run tenso init" is always an answer to a missing token layer.
    const config = loadConfig(cwd);
    if (opts.ui && opts.ui !== config.ui) {
      throw new Error(`${CONFIG_FILENAME} already sets "ui": "${config.ui}". Change it there to use ${opts.ui}.`);
    }
    const cssPath = path.join(cwd, config.tailwind.css);
    if (existsSync(cssPath) && readFileSync(cssPath, "utf-8").includes(TOKEN_LAYER_ANCHOR)) {
      // Nothing to write, but the checks run again: a second run is how people see whether their fixes took.
      const css = readFileSync(cssPath, "utf-8");
      warnWithoutTailwind(css, config.tailwind.css);
      warnUnlayeredRules(css, config.tailwind.css);
      warnMissingPackages(cwd, config);
      const projectPaths = readProjectPaths(cwd);
      reportAliases(cwd, config, projectPaths.source, detectAliasPrefix(cwd, projectPaths) !== null);
      console.log(
        pc.dim(`${getConfigPath(cwd)} already exists and ${config.tailwind.css} has the token layer. Nothing to do.`),
      );
      return;
    }
    console.log(pc.dim(`${CONFIG_FILENAME} already exists. Adding the token layer to ${config.tailwind.css}.`));
    injectTokenLayer(cwd, config.tailwind.css);
    warnMissingPackages(cwd, config);
    return;
  }

  // Without package.json, init is either in the wrong folder or before the app exists, and every guess
  // below (app, ui, CSS path) would be a default that looks detected.
  if (!existsSync(path.join(cwd, "package.json"))) {
    throw new Error(
      `No package.json in ${cwd}. Run "${tensoCommand("init")}" at the root of your project, or start a new one with "${tensoCommand("create")}".`,
    );
  }

  const projectPaths = readProjectPaths(cwd);
  const alias = detectAliasPrefix(cwd, projectPaths);
  const prefix = alias?.prefix ?? "@/";
  const app = detectApp(cwd);
  const ui = opts.ui ? parseUi(opts.ui, app) : detectUi(cwd);
  if (!SUPPORTED_UI.includes(ui)) {
    console.log(
      pc.yellow(
        `⚠ This looks like a ${ui} project. tenso/ui only ships React and Astro components for now, so "tenso add" will refuse to install.`,
      ),
    );
  }

  const defaults = {
    app,
    ui,
    css: defaultCssPath(cwd, app),
    componentsAlias: `${prefix}components`,
    uiAlias: `${prefix}components/ui`,
    blocksAlias: `${prefix}components/blocks`,
    utilsAlias: `${prefix}lib/utils`,
  };

  // Without a terminal the prompt can never be answered and the process would end silently with nothing written.
  if (!opts.yes && !process.stdin.isTTY) {
    throw new Error(
      `tenso init needs a terminal to ask its questions. Run "${tensoCommand("init --yes")}" to use the detected values.`,
    );
  }

  const apps: { title: string; value: App }[] = [
    { title: "Next.js (App Router)", value: "next" },
    { title: "React Router (framework mode)", value: "react-router" },
    { title: "Astro", value: "astro" },
    { title: "Single-page app (Vite + React, no router)", value: "spa" },
    { title: "TanStack Start or TanStack Router (file routes)", value: "tanstack" },
  ];
  const answers = opts.yes
    ? defaults
    : await prompts([
        {
          type: "select",
          name: "app",
          message: "Which app framework are you using?",
          choices: apps,
          initial: apps.findIndex((choice) => choice.value === app),
        },
        {
          type: (prev: App) => (prev === "astro" && !opts.ui ? "select" : null),
          name: "ui",
          message: "Which components?",
          choices: [
            { title: "Native Astro (experimental)", value: "astro" },
            { title: "React", value: "react" },
          ],
          initial: ui === "react" ? 1 : 0,
        },
        {
          type: "text",
          name: "css",
          message: "Where does your global CSS live?",
          initial: (_prev: unknown, values: { app: App }) => defaultCssPath(cwd, values.app),
        },
        { type: "text", name: "componentsAlias", message: "Alias for components", initial: defaults.componentsAlias },
        { type: "text", name: "uiAlias", message: "Alias for primitives", initial: defaults.uiAlias },
        { type: "text", name: "blocksAlias", message: "Alias for blocks", initial: defaults.blocksAlias },
        { type: "text", name: "utilsAlias", message: "Alias for lib/utils", initial: defaults.utilsAlias },
      ]);

  if (!answers.app || !answers.utilsAlias) {
    console.log(pc.red("Cancelled."));
    return;
  }

  // Native Astro was only a guess for the detected app; another one picked in the prompt needs React.
  const pickedUi = (answers.ui as Ui | undefined) ?? (ui === "astro" && answers.app !== "astro" ? "react" : ui);
  const config: TensoConfig = {
    $schema: "https://ui.tenso.co/schema/wireframe.json",
    ui: pickedUi,
    app: answers.app as App,
    tailwind: { css: answers.css },
    aliases: {
      components: answers.componentsAlias,
      ui: answers.uiAlias,
      blocks: answers.blocksAlias,
      utils: answers.utilsAlias,
      hooks: `${prefix}hooks`,
    },
    registries: {
      "@tenso-ui": "https://ui.tenso.co/r/{name}.json",
    },
  };

  saveConfig(cwd, config);
  console.log(pc.green(`✓ Created ${getConfigPath(cwd)}`));

  injectTokenLayer(cwd, config.tailwind.css);
  warnMissingPackages(cwd, config);
  reportAliases(cwd, config, projectPaths.source, alias !== null);
  // create prints its own next steps.
  if (opts.nextHint !== false) {
    console.log(
      pc.dim(`\nNext: ${tensoCommand("add button hero-1")}  (or "${tensoCommand("list")}" to see everything)`),
    );
  }
}

/**
 * Shows where `tenso add` will write, so a wrong guess is caught before
 * any file lands in the wrong folder.
 */
function reportAliases(cwd: string, config: TensoConfig, source: string | null, matched: boolean) {
  const { components, ui, blocks, utils } = config.aliases;
  if (!matched) {
    console.log(
      pc.yellow(
        `⚠ ${source ? `${source} has no "paths" alias` : 'No tsconfig.json or jsconfig.json with a "paths" alias was found'} for ${components}, so "tenso add" can't write files yet.\n` +
          `  ${aliasSetupHint(cwd)}. tenso reads it each time it writes files.`,
      ),
    );
    return;
  }
  const where = [ui, blocks, utils].map((alias) => `${alias} → ${tryAliasToFsPath(alias, cwd) ?? "?"}`);
  console.log(pc.dim(`  Files go to: ${where.join(", ")}`));
  const unresolved = [ui, blocks, utils].filter((alias) => tryAliasToFsPath(alias, cwd) === null);
  if (unresolved.length > 0) {
    console.log(
      pc.yellow(
        `⚠ ${unresolved.join(", ")} can't be resolved to a folder of this project, so "tenso add" will refuse to write there. Add ${unresolved.length > 1 ? "them" : "it"} to the "paths" of tsconfig.json or change ${CONFIG_FILENAME}.`,
      ),
    );
  }
}

/** True when the CSS loads Tailwind CSS v4 (`@import "tailwindcss"`, with or without layers or options). */
export function importsTailwindV4(css: string) {
  return /@import\s+(?:url\(\s*)?["']tailwindcss(?:\/[^"']*)?["']/.test(css);
}

/**
 * The token layer is Tailwind v4 CSS (@theme, @layer) and every component uses
 * Tailwind classes, so without it the project builds but nothing looks right.
 */
function warnWithoutTailwind(css: string, cssRelativePath: string) {
  if (importsTailwindV4(css)) return;
  const v3 = /@tailwind\s+(base|components|utilities)/.test(css);
  console.log(
    pc.yellow(
      `⚠ ${cssRelativePath} ${v3 ? "uses Tailwind CSS v3" : "doesn't import Tailwind CSS"}, and tenso/ui needs Tailwind CSS v4.\n` +
        `  Set it up (https://tailwindcss.com/docs/installation) and put @import "tailwindcss"; at the top of ${cssRelativePath}.`,
    ),
  );
}

const ASTRO_ADD: Record<PackageManager, string> = {
  npm: "npx astro add",
  pnpm: "pnpm astro add",
  yarn: "yarn astro add",
  bun: "bunx astro add",
};

/**
 * The CSS can import Tailwind (init writes the import when it creates the file) while the
 * packages that build it, or React, aren't installed: then the first page tenso writes
 * breaks the build with no hint why. Checks package.json only; a project without one is
 * left alone.
 */
function warnMissingPackages(cwd: string, config: TensoConfig) {
  if (!SUPPORTED_UI.includes(config.ui)) return;
  if (!existsSync(path.join(cwd, "package.json"))) return;
  const deps = readDeps(cwd);
  const css = readFileSync(path.join(cwd, config.tailwind.css), "utf-8");
  const app = config.app ?? detectApp(cwd);
  const react = config.ui === "react";
  const missing = [
    ...(react && !deps.react ? ["react"] : []),
    ...(react && app === "astro" && !deps["@astrojs/react"] ? ["@astrojs/react"] : []),
    // Without the import, warnWithoutTailwind has already said to set Tailwind up.
    ...(!deps.tailwindcss && importsTailwindV4(css) ? ["tailwindcss"] : []),
  ];
  if (missing.length === 0) return;
  const fix =
    app === "astro"
      ? `Add them with: ${ASTRO_ADD[detectPackageManager(cwd)]} ${react ? "react " : ""}tailwind`
      : "Install React 19 and Tailwind CSS v4 (https://tailwindcss.com/docs/installation).";
  console.log(
    pc.yellow(`⚠ package.json has no ${missing.join(", ")}, so the components tenso adds won't build.\n  ${fix}`),
  );
}

// At-rules that hold no plain styles, or only Tailwind's own layered output.
const SAFE_AT_RULES =
  /^@(layer|theme|plugin|source|custom-variant|variant|utility|config|font-face|keyframes|property)\b/;

/**
 * Top-level rules of a CSS file that sit outside any cascade layer, such as a
 * starter's `body { font-family }` or `:root { --background }`. Unlayered
 * styles win over every layer, so they override the token layer. Returns the
 * selectors (or at-rule preludes like `@media (prefers-color-scheme: dark)`).
 */
export function findUnlayeredRules(css: string): string[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const found: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === ";" && depth === 0) start = i + 1;
    else if (char === "{") {
      if (depth === 0) {
        const prelude = source.slice(start, i).trim().replace(/\s+/g, " ");
        if (prelude && !SAFE_AT_RULES.test(prelude)) found.push(prelude);
      }
      depth++;
    } else if (char === "}") {
      depth = Math.max(0, depth - 1);
      if (depth === 0) start = i + 1;
    }
  }
  return [...new Set(found)];
}

function warnUnlayeredRules(css: string, cssRelativePath: string) {
  const rules = findUnlayeredRules(css.split(TOKEN_LAYER_ANCHOR)[0]);
  if (rules.length === 0) return;
  const shown = rules.slice(0, 4).join(", ") + (rules.length > 4 ? ", …" : "");
  console.log(
    pc.yellow(
      `⚠ ${cssRelativePath} has styles outside a layer (${shown}). They win over the token layer, so colors and fonts won't follow the theme.\n` +
        `  If they came with the framework's starter, delete them; to keep them, move them into @layer base { … }.`,
    ),
  );
}

function injectTokenLayer(cwd: string, cssRelativePath: string) {
  const cssPath = path.join(cwd, cssRelativePath);
  const layer = tokenLayerCss();

  if (!existsSync(cssPath)) {
    mkdirSync(path.dirname(cssPath), { recursive: true });
    writeFileSync(cssPath, `@import "tailwindcss";\n\n${layer}`, "utf-8");
    console.log(pc.green(`✓ Created ${cssRelativePath} with the tenso/ui token layer`));
    console.log(pc.dim(`  Nothing imports it yet: import it once from your root layout or entry file.`));
    return;
  }

  const existing = readFileSync(cssPath, "utf-8");
  warnWithoutTailwind(existing, cssRelativePath);
  warnUnlayeredRules(existing, cssRelativePath);
  if (existing.includes(TOKEN_LAYER_ANCHOR)) {
    console.log(pc.dim(`- ${cssRelativePath} already has the tenso/ui token layer, leaving it as-is`));
    return;
  }

  writeFileSync(cssPath, `${existing.trimEnd()}\n\n${layer}`, "utf-8");
  console.log(pc.green(`✓ Added the tenso/ui token layer to the end of ${cssRelativePath}`));
}
