import { writeFileSync } from "node:fs";
import { pc } from "../colors.js";
import { loadConfig } from "../config.js";
import { resolveTheme, themeUrl } from "../theme-client.js";
import {
  buildTheme,
  DEFAULT_THEME,
  describeTheme,
  FONTS,
  fontStack,
  LIGHT_SELECTOR,
  themeCss,
  themeFromId,
  themeOptions,
  type ThemeDefinition,
  type ThemePicks,
} from "@tenso-ui/core";
import { applyFontImports, type VarChange } from "../css-theme.js";
import { addCommandLine, installDependencies, pendingPackages } from "../package-manager.js";
import { applyToTokenLayer, loadCss, planTheme, runTheme } from "../operations/theme.js";
import { tensoCommand } from "../invocation.js";

function printChanges(changes: VarChange[], mode: string) {
  if (changes.length === 0) {
    console.log(pc.dim(`  (${mode}) no changes`));
    return;
  }
  console.log(pc.bold(`  ${mode}:`));
  for (const change of changes) {
    if (change.from) {
      console.log(`    --${change.key}: ${pc.red(change.from)} → ${pc.green(change.to)}`);
    } else {
      console.log(`    --${change.key}: ${pc.green(change.to)} ${pc.dim("(new)")}`);
    }
  }
}

function printFonts(added: string[], removed: string[], mode: "applied" | "diff") {
  if (added.length === 0 && removed.length === 0) return;
  console.log(pc.bold("  fonts:"));
  for (const pkg of added) {
    console.log(`    ${pc.green("+")} @import "${pkg}"`);
  }
  for (const pkg of removed) {
    console.log(`    ${pc.red("-")} @import "${pkg}"`);
  }
  if (removed.length > 0 && mode === "applied") {
    console.log(pc.dim(`    Unused font packages stay installed. Remove them with your package manager if you like.`));
  }
}

/**
 * Every pick of a theme as a list, defaults dimmed, so two themes compare at
 * a glance. With a style (theme create --style), it comes first: the id
 * holds the picks, not the style.
 */
function printPicks(id: string, style?: string) {
  const rows = describeTheme(id);
  const width = Math.max(...rows.map((row) => row.label.length));
  // "default" gets its own column, so it reads even without colors and never mixes with a value in parentheses.
  const valueWidth = Math.max(...rows.map((row) => row.value.length));
  if (style) console.log(`  ${"Style".padEnd(width)}  ${style}`);
  for (const row of rows) {
    const line = `  ${row.label.padEnd(width)}  ${row.value}`;
    console.log(row.isDefault ? pc.dim(`${line.padEnd(width + valueWidth + 4)}  default`) : line);
  }
}

export interface ThemeUseOptions {
  /** Skip installing the theme's font packages (still writes the imports). */
  install?: boolean;
  /** The style the theme was built from, when known. */
  style?: string;
}

function installFonts(cwd: string, fonts: string[]) {
  const pending = pendingPackages(cwd, fonts);
  if (pending.length > 0) console.log(pc.dim(`Installing fonts: ${pending.join(", ")}`));
  const install = installDependencies(cwd, fonts);
  if (!install.ok) {
    console.log(pc.yellow(`\n⚠ Couldn't install the font packages: ${install.error}`));
    console.log(pc.yellow(`  Install them by hand: ${addCommandLine(cwd, fonts) ?? fonts.join(" ")}`));
  }
}

/**
 * Sets only the font tokens and imports for a body font and an optional
 * heading font from the catalog (font ids), leaving colors, radius and
 * shadow as they are, so a new project keeps the neutral wireframe look but loads real
 * fonts. Doesn't record a theme id.
 */
export function applyFonts(
  cwd: string,
  { heading, body = DEFAULT_THEME.body }: { heading?: string; body?: string } = {},
  opts: ThemeUseOptions = {},
) {
  const bodyFont = FONTS.find((font) => font.id === body);
  const headingFont = heading ? FONTS.find((font) => font.id === heading) : bodyFont;
  if (!headingFont || !bodyFont) throw new Error(`Unknown font "${headingFont ? body : heading}".`);
  const packages = [...new Set([headingFont.package, bodyFont.package])];

  const config = loadConfig(cwd);
  const { cssPath, css } = loadCss(cwd, config.tailwind.css);
  const result = applyToTokenLayer(css, LIGHT_SELECTOR, {
    "font-heading": fontStack(headingFont),
    "font-body": fontStack(bodyFont),
    // A font with a single weight would be faked bold at the default 600.
    ...(headingFont.singleWeight ? { "heading-weight": "400" } : {}),
  });
  if (!result.found) {
    throw new Error(
      `Couldn't find the "${LIGHT_SELECTOR} { ... }" block of the token layer in ${config.tailwind.css}. Run "${tensoCommand("init")}" to add the token layer back.`,
    );
  }
  const fontResult = applyFontImports(result.css, packages);
  if (opts.install !== false) installFonts(cwd, packages);
  writeFileSync(cssPath, fontResult.css, "utf-8");
  return packages;
}

export async function themeUseCommand(id: string, cwd: string, opts: ThemeUseOptions = {}) {
  applyAndPrint(resolveTheme(id), cwd, opts);
}

function applyAndPrint(theme: ThemeDefinition, cwd: string, opts: ThemeUseOptions) {
  const { plan, install } = runTheme(cwd, theme, {
    install: opts.install,
    onInstall: (fonts) => console.log(pc.dim(`Installing fonts: ${fonts.join(", ")}`)),
  });
  if (install && !install.ok) {
    console.log(pc.yellow(`\n⚠ Couldn't install the font packages: ${install.error}`));
    console.log(
      pc.yellow(`  Install them by hand: ${addCommandLine(cwd, plan.fonts.packages) ?? plan.fonts.packages.join(" ")}`),
    );
  }

  // The variables it changed are what "tenso theme diff" is for; here the picks say what the theme is.
  console.log(pc.green(`\n✓ Applied theme ${theme.id} to ${plan.css}\n`));
  printPicks(theme.id, opts.style);
  console.log();
  printFonts(plan.fonts.added, plan.fonts.removed, "applied");
  // --skip-install still writes the imports, which don't resolve until the packages are there.
  const pending = opts.install === false ? addCommandLine(cwd, plan.fonts.packages) : null;
  if (pending) console.log(pc.yellow(`⚠ Fonts not installed (--skip-install). Install them: ${pending}`));
  console.log(pc.dim(`  Edit it on /themes: ${themeUrl(theme.id)}`));
}

export async function themeDiffCommand(id: string, cwd: string) {
  const theme = resolveTheme(id);
  const plan = planTheme(cwd, theme);
  console.log(pc.bold(`Diff against theme ${theme.id} (nothing was written):\n`));
  printChanges(plan.light, "light");
  if (theme.dark) printChanges(plan.dark, "dark");
  printFonts(plan.fonts.added, plan.fonts.removed, "diff");
}

export interface ThemeCreateOptions extends ThemePicks {
  /** Only print the id, don't touch the project. */
  print?: boolean;
  /** Only print the theme's CSS variables, don't touch the project. */
  css?: boolean;
  json?: boolean;
  install?: boolean;
}

/**
 * Builds a theme from a style and options, prints its id and, unless print
 * is set, applies it like "theme use".
 */
export async function themeCreateCommand(cwd: string, opts: ThemeCreateOptions) {
  const { print, css, json, install, ...picks } = opts;
  const built = buildTheme(picks);
  const theme = themeFromId(built.id);
  const url = themeUrl(built.id);
  if (css) {
    if (json)
      console.log(JSON.stringify({ id: built.id, selection: built.selection, url, css: themeCss(theme) }, null, 2));
    else console.log(themeCss(theme));
    return;
  }
  if (print) {
    if (json) console.log(JSON.stringify({ id: built.id, selection: built.selection, url }, null, 2));
    else {
      console.log(built.id);
      console.log(pc.dim(`Open it in the theme editor: ${url}`));
    }
    return;
  }
  if (json) {
    const { plan, install: installed } = runTheme(cwd, theme, { install, quiet: true });
    console.log(
      JSON.stringify(
        {
          id: built.id,
          selection: built.selection,
          url,
          css: plan.css,
          light: plan.light,
          dark: plan.dark,
          fonts: { added: plan.fonts.added, removed: plan.fonts.removed },
          install: installed,
        },
        null,
        2,
      ),
    );
    return;
  }
  applyAndPrint(theme, cwd, { install, style: built.style });
}

/** Prints every style and option a theme can use. */
export async function themeOptionsCommand(opts: { json?: boolean }) {
  const options = themeOptions();
  if (opts.json) {
    console.log(JSON.stringify(options, null, 2));
    return;
  }
  const row = (label: string, values: string[]) => console.log(`${pc.bold(label)} ${values.join(", ")}`);
  console.log(pc.bold("Styles"));
  for (const style of options.styles) console.log(`  ${style.name.padEnd(10)} ${pc.dim(style.description)}`);
  console.log();
  row(
    "--base",
    options.bases.map((base) => base.id),
  );
  row("--color", [...options.colors.map((color) => color.id), "none"]);
  for (const category of ["sans", "display", "serif", "mono"] as const) {
    row(
      `--body/--heading (${category})`,
      options.fonts.filter((font) => font.category === category).map((font) => font.id),
    );
  }
  row(
    "--radius",
    options.radii.map((radius) => radius.id),
  );
  row(
    "--fields",
    options.fields.map((field) => field.id),
  );
  row(
    "--heading-weight",
    options.headingWeights.map((weight) => weight.id),
  );
  row(
    "--heading-tracking",
    options.headingTrackings.map((tracking) => tracking.id),
  );
  row(
    "--heading-scale",
    options.headingScales.map((scale) => scale.id),
  );
  row(
    "--shadow",
    options.shadows.map((shadow) => shadow.id),
  );
  const defaults = Object.entries(options.defaults).map(([key, value]) => `${key} ${value}`);
  console.log(pc.dim(`\nDefaults: ${defaults.join(", ")}, no color and no heading font.`));
  console.log(pc.dim("Display fonts are meant for headings."));
}
