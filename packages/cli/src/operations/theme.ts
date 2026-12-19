import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DARK_SELECTOR, LIGHT_SELECTOR, TOKEN_LAYER_ANCHOR, type ThemeDefinition } from "@tenso-ui/core";
import { loadConfig } from "../config.js";
import { applyFontImports, applyTokensToCss, type VarChange } from "../css-theme.js";
import { installDependencies, pendingPackages } from "../package-manager.js";
import { tensoCommand } from "../invocation.js";

/** Applies tokens inside the token layer only, so the user's own CSS before it stays untouched. */
export function applyToTokenLayer(css: string, selector: string, tokens: Record<string, string>) {
  const start = Math.max(0, css.indexOf(TOKEN_LAYER_ANCHOR));
  const result = applyTokensToCss(css.slice(start), selector, tokens);
  return { ...result, css: css.slice(0, start) + result.css };
}

export function loadCss(cwd: string, cssRelativePath: string): { cssPath: string; css: string } {
  const cssPath = path.join(cwd, cssRelativePath);
  if (!existsSync(cssPath)) {
    throw new Error(
      `Could not find ${cssRelativePath}. Run "${tensoCommand("init")}" to create it with the token layer.`,
    );
  }
  return { cssPath, css: readFileSync(cssPath, "utf-8") };
}

export interface ThemePlan {
  /** CSS file from wireframe.json, relative to the project. */
  css: string;
  cssPath: string;
  /** The CSS with the theme applied. */
  nextCss: string;
  light: VarChange[];
  dark: VarChange[];
  fonts: { packages: string[]; added: string[]; removed: string[] };
}

/** Works out what applying a theme changes in the project's CSS, without writing anything. */
export function planTheme(cwd: string, theme: ThemeDefinition): ThemePlan {
  const config = loadConfig(cwd);
  const { cssPath, css } = loadCss(cwd, config.tailwind.css);

  const light = applyToTokenLayer(css, LIGHT_SELECTOR, theme.light);
  if (!light.found) {
    throw new Error(
      `Couldn't find the "${LIGHT_SELECTOR} { ... }" block of the token layer in ${config.tailwind.css}. Run "${tensoCommand("init")}" to add the token layer back.`,
    );
  }
  let nextCss = light.css;
  let dark: VarChange[] = [];
  if (theme.dark) {
    const darkResult = applyToTokenLayer(nextCss, DARK_SELECTOR, theme.dark);
    nextCss = darkResult.css;
    dark = darkResult.changes;
  }
  const packages = theme.fonts ?? [];
  const fonts = applyFontImports(nextCss, packages);
  return {
    css: config.tailwind.css,
    cssPath,
    nextCss: fonts.css,
    light: light.changes,
    dark,
    fonts: { packages, added: fonts.added, removed: fonts.removed },
  };
}

export interface ThemeInstallResult {
  installed: string[];
  skipped: string[];
  ok: boolean;
  error?: string;
}

/**
 * Writes the theme into the project's CSS and installs its font packages
 * (unless install is false). With quiet, the package manager's output goes
 * to stderr, as tenso mcp needs.
 */
export function runTheme(
  cwd: string,
  theme: ThemeDefinition,
  opts: { install?: boolean; quiet?: boolean; onInstall?: (packages: string[]) => void } = {},
): { plan: ThemePlan; install: ThemeInstallResult | null } {
  const plan = planTheme(cwd, theme);
  let install: ThemeInstallResult | null = null;
  if (plan.fonts.packages.length > 0 && opts.install !== false) {
    const pending = pendingPackages(cwd, plan.fonts.packages);
    if (pending.length > 0) opts.onInstall?.(pending);
    install = installDependencies(cwd, plan.fonts.packages, { quiet: opts.quiet });
  }
  writeFileSync(plan.cssPath, plan.nextCss, "utf-8");
  return { plan, install };
}
