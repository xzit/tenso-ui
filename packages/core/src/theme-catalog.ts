/**
 * Curated catalog of theme options. A theme id is a short code made of
 * indexes into these lists (see theme-codec.ts), so a whole theme fits in a
 * URL and resolves offline.
 *
 * Colors are Radix Colors' scales (palette.ts): its six grays as base colors
 * and its 25 colors as theme colors, with each token on the step Radix's guide
 * gives it (colorTokens). The radius options follow Radix Themes' radius
 * factors (MIT; see THIRD_PARTY_NOTICES.md) applied to Tailwind's radius scale.
 * Fonts, heading weights, heading tracking, heading scales, shadows and field
 * styles are tenso/ui's own picks.
 *
 * Every list is append-only once theme ids are public. Adding options at the
 * end is safe; inserting, reordering or removing entries changes every theme
 * id already shared. The order is frozen by packages/cli/test/cli.test.ts.
 */

import { isHexColor, normalizeHex } from "./color.js";
import { BLACK_ALPHA, SCALE_STEPS, SCALES } from "./palette.js";
import { closestGrayScale, customAccentScale } from "./palette-generator.js";

export type TokenValues = Record<string, string>;

export interface BaseColorOption {
  /** Stable name, used by the theme builder and in theme names. */
  id: string;
  title: string;
  /** Key in SCALES. "auto" has none: it takes the gray that Radix pairs with the theme color. */
  scale?: string;
}

export interface ColorOption {
  /** Stable name and key in SCALES. */
  id: string;
  title: string;
  /** The gray scale Radix pairs with this color, the closest in hue. Auto picks it. */
  gray: string;
  /** Radix designs step 9 of this color for dark text, not white (sky, mint, lime, yellow, amber). */
  darkText?: true;
  /** A custom theme color ("#rrggbb"), with its scale from Radix's custom palette generator. See customThemeColor. */
  hex?: string;
}

/** Display fonts are for headings; they fall back to sans unless `fallback` says otherwise. */
export type FontCategory = "sans" | "display" | "serif" | "mono";

export interface FontOption {
  id: string;
  /** Display name, e.g. "Space Grotesk". */
  name: string;
  /** CSS family name that the Fontsource package registers, e.g. "Space Grotesk Variable". */
  family: string;
  category: FontCategory;
  /** Generic family a display font falls back to. Default "sans". */
  fallback?: "sans" | "serif";
  /**
   * Fontsource package with the font files. "tenso theme use" installs it and
   * imports it in the CSS file, so the font loads the same way in every app.
   */
  package: string;
  /**
   * The font ships one weight only, so a heading weight can't apply: themes
   * set headings in it to 400 and /themes disables the weight picker.
   */
  singleWeight?: true;
}

export interface RadiusOption {
  id: string;
  title: string;
  /** --radius-factor: multiplies Tailwind's radius scale (rounded-xs to rounded-4xl). */
  factor: string;
  /** --radius-full: 9999px turns controls into pills, as in Radix Themes; 0px otherwise. */
  full: string;
}

/**
 * Base colors: the gray scale every token is built on (background, text,
 * borders, and primary when no theme color is picked). Radix
 * says pure gray goes with any color; Auto takes the gray whose hue is closest
 * to the theme color, as Radix suggests, and pure gray without one. "auto" is
 * the default.
 */
export const BASE_COLORS: BaseColorOption[] = [
  { id: "auto", title: "Auto" }, // 0
  { id: "gray", title: "Gray", scale: "gray" }, // 1
  { id: "mauve", title: "Mauve", scale: "mauve" }, // 2
  { id: "slate", title: "Slate", scale: "slate" }, // 3
  { id: "sage", title: "Sage", scale: "sage" }, // 4
  { id: "olive", title: "Olive", scale: "olive" }, // 5
  { id: "sand", title: "Sand", scale: "sand" }, // 6
];

/**
 * Theme colors, in Radix's hue order: picked on top of a base color, their
 * scale becomes the primary scale. Pairings follow Radix's "Composing a
 * palette" guide; it doesn't list gold and bronze, which take sand, the
 * closest gray in hue.
 */
export const THEME_COLORS: ColorOption[] = [
  { id: "gold", title: "Gold", gray: "sand" }, // 0
  { id: "bronze", title: "Bronze", gray: "sand" }, // 1
  { id: "brown", title: "Brown", gray: "sand" }, // 2
  { id: "yellow", title: "Yellow", gray: "sand", darkText: true }, // 3
  { id: "amber", title: "Amber", gray: "sand", darkText: true }, // 4
  { id: "orange", title: "Orange", gray: "sand" }, // 5
  { id: "tomato", title: "Tomato", gray: "mauve" }, // 6
  { id: "red", title: "Red", gray: "mauve" }, // 7
  { id: "ruby", title: "Ruby", gray: "mauve" }, // 8
  { id: "crimson", title: "Crimson", gray: "mauve" }, // 9
  { id: "pink", title: "Pink", gray: "mauve" }, // 10
  { id: "plum", title: "Plum", gray: "mauve" }, // 11
  { id: "purple", title: "Purple", gray: "mauve" }, // 12
  { id: "violet", title: "Violet", gray: "mauve" }, // 13
  { id: "iris", title: "Iris", gray: "slate" }, // 14
  { id: "indigo", title: "Indigo", gray: "slate" }, // 15
  { id: "blue", title: "Blue", gray: "slate" }, // 16
  { id: "cyan", title: "Cyan", gray: "slate" }, // 17
  { id: "teal", title: "Teal", gray: "sage" }, // 18
  { id: "jade", title: "Jade", gray: "sage" }, // 19
  { id: "green", title: "Green", gray: "sage" }, // 20
  { id: "grass", title: "Grass", gray: "olive" }, // 21
  { id: "lime", title: "Lime", gray: "olive", darkText: true }, // 22
  { id: "mint", title: "Mint", gray: "sage", darkText: true }, // 23
  { id: "sky", title: "Sky", gray: "slate", darkText: true }, // 24
];

/**
 * A custom theme color from any hex color, such as a brand color. Its scale
 * comes from Radix's custom palette generator (palette-generator.ts), with
 * the color itself on step 9. Auto pairs it with the gray of the catalog
 * color closest in hue, as Radix suggests. Its id is the hex color, which is
 * how theme ids and the CLI name it.
 */
export function customThemeColor(hex: string): ColorOption {
  const value = normalizeHex(hex);
  return { id: value, title: value.toUpperCase(), gray: closestGrayScale(value, THEME_COLORS), hex: value };
}

/** A theme color by catalog id or hex color. Throws with the valid ids otherwise. */
export function findThemeColor(id: string): ColorOption {
  if (isHexColor(id)) return customThemeColor(id);
  const option = THEME_COLORS.find((entry) => entry.id === id);
  if (!option) {
    const ids = THEME_COLORS.map((entry) => entry.id).join(", ");
    throw new Error(`Unknown theme color "${id}". Use a hex color or one of: ${ids}.`);
  }
  return option;
}

/**
 * Radius options, from square to round, with Radix Themes' factors: None 0,
 * Small 0.75, Medium 1 (the default: Tailwind's own values), Large 1.5. "full"
 * keeps Large's corners for cards and the rest of the scale, and makes buttons,
 * inputs, selects and badges pills through --radius-full, as Radix Themes'
 * full radius does; textareas stop at rounded-md, since several lines can't be a pill.
 */
export const RADII: RadiusOption[] = [
  { id: "medium", title: "Medium", factor: "1", full: "0px" }, // 0
  { id: "none", title: "None", factor: "0", full: "0px" }, // 1
  { id: "small", title: "Small", factor: "0.75", full: "0px" }, // 2
  { id: "large", title: "Large", factor: "1.5", full: "0px" }, // 3
  { id: "full", title: "Full", factor: "1.5", full: "9999px" }, // 4
];

/**
 * Fonts a theme can use. Body text picks one; headings use the body font or
 * pick their own.
 */
export const FONTS: FontOption[] = [
  { id: "geist", name: "Geist", family: "Geist Variable", category: "sans", package: "@fontsource-variable/geist" }, // 0
  { id: "inter", name: "Inter", family: "Inter Variable", category: "sans", package: "@fontsource-variable/inter" }, // 1
  {
    id: "work-sans",
    name: "Work Sans",
    family: "Work Sans Variable",
    category: "sans",
    package: "@fontsource-variable/work-sans",
  }, // 2
  {
    id: "instrument-sans",
    name: "Instrument Sans",
    family: "Instrument Sans Variable",
    category: "sans",
    package: "@fontsource-variable/instrument-sans",
  }, // 3
  {
    id: "red-hat-text",
    name: "Red Hat Text",
    family: "Red Hat Text Variable",
    category: "sans",
    package: "@fontsource-variable/red-hat-text",
  }, // 4
  {
    id: "archivo",
    name: "Archivo",
    family: "Archivo Variable",
    category: "sans",
    package: "@fontsource-variable/archivo",
  }, // 5
  {
    id: "schibsted-grotesk",
    name: "Schibsted Grotesk",
    family: "Schibsted Grotesk Variable",
    category: "sans",
    package: "@fontsource-variable/schibsted-grotesk",
  }, // 6
  {
    id: "source-sans-3",
    name: "Source Sans 3",
    family: "Source Sans 3 Variable",
    category: "sans",
    package: "@fontsource-variable/source-sans-3",
  }, // 7
  {
    id: "atkinson-hyperlegible-next",
    name: "Atkinson Hyperlegible Next",
    family: "Atkinson Hyperlegible Next Variable",
    category: "sans",
    package: "@fontsource-variable/atkinson-hyperlegible-next",
  }, // 8
  {
    id: "montserrat",
    name: "Montserrat",
    family: "Montserrat Variable",
    category: "sans",
    package: "@fontsource-variable/montserrat",
  }, // 9
  { id: "outfit", name: "Outfit", family: "Outfit Variable", category: "sans", package: "@fontsource-variable/outfit" }, // 10
  {
    id: "manrope",
    name: "Manrope",
    family: "Manrope Variable",
    category: "sans",
    package: "@fontsource-variable/manrope",
  }, // 11
  { id: "sora", name: "Sora", family: "Sora Variable", category: "sans", package: "@fontsource-variable/sora" }, // 12
  {
    id: "raleway",
    name: "Raleway",
    family: "Raleway Variable",
    category: "sans",
    package: "@fontsource-variable/raleway",
  }, // 13
  {
    id: "plus-jakarta-sans",
    name: "Plus Jakarta Sans",
    family: "Plus Jakarta Sans Variable",
    category: "sans",
    package: "@fontsource-variable/plus-jakarta-sans",
  }, // 14
  {
    id: "figtree",
    name: "Figtree",
    family: "Figtree Variable",
    category: "sans",
    package: "@fontsource-variable/figtree",
  }, // 15
  { id: "nunito", name: "Nunito", family: "Nunito Variable", category: "sans", package: "@fontsource-variable/nunito" }, // 16
  {
    id: "space-grotesk",
    name: "Space Grotesk",
    family: "Space Grotesk Variable",
    category: "sans",
    package: "@fontsource-variable/space-grotesk",
  }, // 17
  {
    id: "bricolage-grotesque",
    name: "Bricolage Grotesque",
    family: "Bricolage Grotesque Variable",
    category: "display",
    package: "@fontsource-variable/bricolage-grotesque",
  }, // 18
  { id: "syne", name: "Syne", family: "Syne Variable", category: "display", package: "@fontsource-variable/syne" }, // 19
  {
    id: "playfair-display",
    name: "Playfair Display",
    family: "Playfair Display Variable",
    category: "display",
    fallback: "serif",
    package: "@fontsource-variable/playfair-display",
  }, // 20
  {
    id: "bodoni-moda",
    name: "Bodoni Moda",
    family: "Bodoni Moda Variable",
    category: "display",
    fallback: "serif",
    package: "@fontsource-variable/bodoni-moda",
  }, // 21
  {
    id: "big-shoulders-display",
    name: "Big Shoulders Display",
    family: "Big Shoulders Display Variable",
    category: "display",
    package: "@fontsource-variable/big-shoulders-display",
  }, // 22
  {
    id: "unbounded",
    name: "Unbounded",
    family: "Unbounded Variable",
    category: "display",
    package: "@fontsource-variable/unbounded",
  }, // 23
  { id: "saira", name: "Saira", family: "Saira Variable", category: "display", package: "@fontsource-variable/saira" }, // 24
  {
    id: "newsreader",
    name: "Newsreader",
    family: "Newsreader Variable",
    category: "serif",
    package: "@fontsource-variable/newsreader",
  }, // 25
  { id: "lora", name: "Lora", family: "Lora Variable", category: "serif", package: "@fontsource-variable/lora" }, // 26
  {
    id: "merriweather",
    name: "Merriweather",
    family: "Merriweather Variable",
    category: "serif",
    package: "@fontsource-variable/merriweather",
  }, // 27
  {
    id: "libre-baskerville",
    name: "Libre Baskerville",
    family: "Libre Baskerville Variable",
    category: "serif",
    package: "@fontsource-variable/libre-baskerville",
  }, // 28
  {
    id: "literata",
    name: "Literata",
    family: "Literata Variable",
    category: "serif",
    package: "@fontsource-variable/literata",
  }, // 29
  {
    id: "eb-garamond",
    name: "EB Garamond",
    family: "EB Garamond Variable",
    category: "serif",
    package: "@fontsource-variable/eb-garamond",
  }, // 30
  {
    id: "fraunces",
    name: "Fraunces",
    family: "Fraunces Variable",
    category: "serif",
    package: "@fontsource-variable/fraunces",
  }, // 31
  {
    id: "instrument-serif",
    name: "Instrument Serif",
    family: "Instrument Serif",
    category: "serif",
    package: "@fontsource/instrument-serif",
    singleWeight: true,
  }, // 32
  {
    id: "roboto-slab",
    name: "Roboto Slab",
    family: "Roboto Slab Variable",
    category: "serif",
    package: "@fontsource-variable/roboto-slab",
  }, // 33
  {
    id: "bitter",
    name: "Bitter",
    family: "Bitter Variable",
    category: "serif",
    package: "@fontsource-variable/bitter",
  }, // 34
  {
    id: "besley",
    name: "Besley",
    family: "Besley Variable",
    category: "serif",
    package: "@fontsource-variable/besley",
  }, // 35
  {
    id: "montagu-slab",
    name: "Montagu Slab",
    family: "Montagu Slab Variable",
    category: "serif",
    package: "@fontsource-variable/montagu-slab",
  }, // 36
  {
    id: "jetbrains-mono",
    name: "JetBrains Mono",
    family: "JetBrains Mono Variable",
    category: "mono",
    package: "@fontsource-variable/jetbrains-mono",
  }, // 37
  {
    id: "geist-mono",
    name: "Geist Mono",
    family: "Geist Mono Variable",
    category: "mono",
    package: "@fontsource-variable/geist-mono",
  }, // 38
  {
    id: "martian-mono",
    name: "Martian Mono",
    family: "Martian Mono Variable",
    category: "mono",
    package: "@fontsource-variable/martian-mono",
  }, // 39
  {
    id: "libre-franklin",
    name: "Libre Franklin",
    family: "Libre Franklin Variable",
    category: "sans",
    package: "@fontsource-variable/libre-franklin",
  }, // 40
  {
    id: "epilogue",
    name: "Epilogue",
    family: "Epilogue Variable",
    category: "sans",
    package: "@fontsource-variable/epilogue",
  }, // 41
  {
    id: "albert-sans",
    name: "Albert Sans",
    family: "Albert Sans Variable",
    category: "sans",
    package: "@fontsource-variable/albert-sans",
  }, // 42
  {
    id: "dm-sans",
    name: "DM Sans",
    family: "DM Sans Variable",
    category: "sans",
    package: "@fontsource-variable/dm-sans",
  }, // 43
  { id: "karla", name: "Karla", family: "Karla Variable", category: "sans", package: "@fontsource-variable/karla" }, // 44
  {
    id: "archivo-narrow",
    name: "Archivo Narrow",
    family: "Archivo Narrow Variable",
    category: "sans",
    package: "@fontsource-variable/archivo-narrow",
  }, // 45
  { id: "mulish", name: "Mulish", family: "Mulish Variable", category: "sans", package: "@fontsource-variable/mulish" }, // 46
  {
    id: "golos-text",
    name: "Golos Text",
    family: "Golos Text Variable",
    category: "sans",
    package: "@fontsource-variable/golos-text",
  }, // 47
  {
    id: "merriweather-sans",
    name: "Merriweather Sans",
    family: "Merriweather Sans Variable",
    category: "sans",
    package: "@fontsource-variable/merriweather-sans",
  }, // 48
  {
    id: "open-sans",
    name: "Open Sans",
    family: "Open Sans Variable",
    category: "sans",
    package: "@fontsource-variable/open-sans",
  }, // 49
  {
    id: "playfair",
    name: "Playfair",
    family: "Playfair Variable",
    category: "serif",
    package: "@fontsource-variable/playfair",
  }, // 50
  {
    id: "petrona",
    name: "Petrona",
    family: "Petrona Variable",
    category: "serif",
    package: "@fontsource-variable/petrona",
  }, // 51
  {
    id: "source-serif-4",
    name: "Source Serif 4",
    family: "Source Serif 4 Variable",
    category: "serif",
    package: "@fontsource-variable/source-serif-4",
  }, // 52
  {
    id: "noto-serif",
    name: "Noto Serif",
    family: "Noto Serif Variable",
    category: "serif",
    package: "@fontsource-variable/noto-serif",
  }, // 53
  {
    id: "roboto-mono",
    name: "Roboto Mono",
    family: "Roboto Mono Variable",
    category: "mono",
    package: "@fontsource-variable/roboto-mono",
  }, // 54
  { id: "jost", name: "Jost", family: "Jost Variable", category: "sans", package: "@fontsource-variable/jost" }, // 55
  {
    id: "oswald",
    name: "Oswald",
    family: "Oswald Variable",
    category: "display",
    package: "@fontsource-variable/oswald",
  }, // 56
  {
    id: "fredoka",
    name: "Fredoka",
    family: "Fredoka Variable",
    category: "display",
    package: "@fontsource-variable/fredoka",
  }, // 57
  {
    id: "cormorant-garamond",
    name: "Cormorant Garamond",
    family: "Cormorant Garamond Variable",
    category: "display",
    fallback: "serif",
    package: "@fontsource-variable/cormorant-garamond",
  }, // 58
  {
    id: "fira-code",
    name: "Fira Code",
    family: "Fira Code Variable",
    category: "mono",
    package: "@fontsource-variable/fira-code",
  }, // 59
];

/** Gray scale key of a base color, resolving Auto against the theme color. */
export function grayScaleOf(base: BaseColorOption, color?: ColorOption): string {
  return base.scale ?? color?.gray ?? "gray";
}

function scaleVars(name: string, solid: string[], alpha: string[]): TokenValues {
  const vars: TokenValues = {};
  SCALE_STEPS.forEach((step, index) => {
    vars[`${name}-${step}`] = solid[index]!;
  });
  SCALE_STEPS.forEach((step, index) => {
    vars[`${name}-a${step}`] = alpha[index]!;
  });
  return vars;
}

/** The four color scales. Each has the same roles, named after it (SCALE_ROLES). */
export const COLOR_SCALES = ["gray", "primary", "destructive"] as const;

/**
 * Roles of every scale, as [role after the scale's name, source]. Each sits on
 * the step Radix's guide gives its job: 1 the app background, 2 a subtle
 * background (cards, panels), 3, 4 and 5 a component background at rest, on
 * hover and pressed or selected (Radix Themes' soft variant), 6 a
 * non-interactive border, alpha 7 an interactive one (fields, outline
 * buttons, as in Radix Themes' surface variant), 8 a focus ring, 9 and 10 a
 * solid fill and its hover, 11 low-contrast text, and the contrast color the
 * text on step 9.
 */
export const SCALE_ROLES: [role: string, source: string][] = [
  ["background", "1"],
  ["surface", "2"],
  ["muted", "3"],
  ["muted-hover", "4"],
  ["muted-active", "5"],
  ["border", "6"],
  ["input", "a7"],
  ["ring", "8"],
  ["", "9"],
  ["hover", "10"],
  ["muted-foreground", "11"],
  ["foreground", "contrast"],
];

/**
 * Color roles, each with the chain of variables it reads, last the source:
 * `border` reads `--border`, else `--gray-border`, else `--gray-6`. Only the
 * sources are written in the token blocks (colorTokens: a theme writes only
 * themeColorTokens, the rest are FIXED_COLOR_TOKENS); the others are
 * optional, undefined until an element sets one, so a class like
 * `[--border:--theme(--color-primary-border)]` recolors that element and everything in it.
 *
 * - Scale roles: the same set for gray, primary and destructive
 *   (SCALE_ROLES), as `primary-surface` or `destructive-ring`. The gray's
 *   background is the page.
 * - Default roles, with no scale in their name: what components use unless
 *   they want a scale. They mix the scales: the gray's background, surface,
 *   muted fills, borders and muted text, primary's ring, foreground on gray
 *   12 (the text on the background, as in shadcn/ui) and placeholders on gray
 *   alpha 10.
 */
export const COLOR_ROLES: Record<string, string[]> = (() => {
  const roles: Record<string, string[]> = {};
  for (const scale of COLOR_SCALES)
    for (const [role, source] of SCALE_ROLES) {
      const name = role ? `${scale}-${role}` : scale;
      roles[name] = [name, scale === "gray" && role === "background" ? "page" : `${scale}-${source}`];
    }
  for (const [role] of SCALE_ROLES) {
    if (!role || role === "hover" || role === "foreground") continue;
    roles[role] = [role, ...roles[`${role === "ring" ? "primary" : "gray"}-${role}`]!];
  }
  roles.foreground = ["foreground", "gray-12"];
  roles.placeholder = ["placeholder", "gray-a10"];
  return roles;
})();

/** The CSS value of a color role: `var(--border, var(--gray-border, var(--gray-6)))`. */
export function colorRoleValue(role: string): string {
  const chain = COLOR_ROLES[role];
  if (!chain) throw new Error(`Unknown color role: ${role}`);
  return chain.reduceRight((fallback, name) => `var(--${name}${fallback ? `, ${fallback}` : ""})`, "");
}

/**
 * Color tokens of a base color and theme color, for light and dark mode. They
 * are the sources, the only colors written in the token blocks; color roles
 * (COLOR_ROLES) read them where they are used, so an element that sets a
 * source or a role recolors what it holds. Sources:
 *
 * - --gray-1 … 12 and --gray-a1 … a12: the base color's gray.
 * - --primary-1 … 12 and --primary-a1 … a12: the theme color, or the gray
 *   without one. Without a theme color, steps 9 and 10 (solid and its hover)
 *   are the gray's step 12 and a hover of it instead of a mid gray, so solid
 *   buttons keep full contrast.
 * - --destructive-1 … 12 and --destructive-a1 … a12: Radix's red, for errors
 *   and destructive actions, whatever the theme color.
 * - --page: the page color, which Radix gives no step: white in light mode and
 *   gray 1 in dark mode.
 * - --gray-contrast, --primary-contrast and --destructive-contrast: the text
 *   color on step 9 (Radix Themes' --accent-contrast): white, dark on bright
 *   colors (sky, mint, lime, yellow, amber), and step 1 on primary without a
 *   theme color. A custom theme color takes the one Radix's generator picks.
 *
 * Sources are the theme's own values: components, blocks and users read
 * roles, never a step, so nothing outside the theme names a number. To set a
 * variable to a role, use `--theme()`: `[--input:--theme(--color-destructive-input)]`.
 *
 * Fields and overlays have tokens of their own: --field (gray alpha 3) and
 * --field-surface for field fills (FIELD_STYLES), --overlay behind dialogs and
 * --shadow-color for the theme's shadows.
 */
const WHITE = "oklch(1 0 0)";

/**
 * The colors a theme picks: the gray scale and the primary scale, each with its
 * contrast color. Without a theme color, primary reads the gray step by step,
 * with step 9 set to the gray's text color so solid fills keep full contrast.
 */
export function themeColorTokens(
  base: BaseColorOption,
  color?: ColorOption,
): { light: TokenValues; dark: TokenValues } {
  const grayKey = grayScaleOf(base, color);
  const gray = SCALES[grayKey]!;
  const primary = SCALES[color?.hex ? grayKey : (color?.id ?? grayKey)]!;
  const primaryVars = (mode: "light" | "dark"): TokenValues => {
    if (!color) {
      const vars: TokenValues = {};
      for (const prefix of ["", "a"])
        for (const step of SCALE_STEPS) vars[`primary-${prefix}${step}`] = `var(--gray-${prefix}${step})`;
      vars["primary-9"] = "var(--gray-12)";
      vars["primary-10"] = "color-mix(in oklab, var(--gray-12) 90%, var(--gray-1))";
      return { ...vars, "primary-contrast": "var(--gray-1)" };
    }
    if (color.hex) {
      const custom = customAccentScale(color.hex, grayKey, mode);
      return { ...scaleVars("primary", custom.solid, custom.alpha), "primary-contrast": custom.contrast };
    }
    return {
      ...scaleVars("primary", primary[mode], mode === "light" ? primary.lightAlpha : primary.darkAlpha),
      "primary-contrast": color.darkText ? gray.light[11]! : WHITE,
    };
  };
  const modeVars = (mode: "light" | "dark"): TokenValues => ({
    ...scaleVars("gray", gray[mode], mode === "light" ? gray.lightAlpha : gray.darkAlpha),
    "gray-contrast": WHITE,
    ...primaryVars(mode),
  });
  return { light: modeVars("light"), dark: modeVars("dark") };
}

/**
 * The colors no theme pick changes, written once in the token layer: the
 * destructive scale (Radix's red) and its contrast, the page, and the field,
 * overlay and shadow colors.
 */
export const FIXED_COLOR_TOKENS: { light: TokenValues; dark: TokenValues } = (() => {
  const red = SCALES.red!;
  const modeVars = (mode: "light" | "dark"): TokenValues => ({
    ...scaleVars("destructive", red[mode], mode === "light" ? red.lightAlpha : red.darkAlpha),
    "destructive-contrast": WHITE,
  });
  return {
    light: {
      ...modeVars("light"),
      page: WHITE,
      field: "var(--gray-a3)",
      "field-surface": "oklch(1 0 0 / 0.85)",
      overlay: BLACK_ALPHA[7]!,
      "shadow-color": "var(--gray-a4)",
    },
    dark: {
      ...modeVars("dark"),
      page: "var(--gray-1)",
      field: "var(--gray-a3)",
      "field-surface": "oklch(0 0 0 / 0.25)",
      overlay: BLACK_ALPHA[10]!,
      "shadow-color": BLACK_ALPHA[2]!,
    },
  };
})();

/** Every color source for a theme: its picks, then the fixed colors. */
export function colorTokens(base: BaseColorOption, color?: ColorOption): { light: TokenValues; dark: TokenValues } {
  const picked = themeColorTokens(base, color);
  return {
    light: { ...picked.light, ...FIXED_COLOR_TOKENS.light },
    dark: { ...picked.dark, ...FIXED_COLOR_TOKENS.dark },
  };
}

/** Step 9 of a color in light mode, for swatches. A hex color is its own swatch. */
export function colorSwatch(scale: string): string {
  return isHexColor(scale) ? normalizeHex(scale) : SCALES[scale]!.light[8]!;
}

export interface TokenOption {
  id: string;
  title: string;
  value: string;
}

/** --heading-weight: weight of headings and display text. "semibold" is the default. */
export const HEADING_WEIGHTS: TokenOption[] = [
  { id: "semibold", title: "Semibold", value: "600" }, // 0
  { id: "medium", title: "Medium", value: "500" }, // 1
  { id: "bold", title: "Bold", value: "700" }, // 2
];

/** --heading-tracking: letter spacing of headings and display text. "normal" is the default. */
export const HEADING_TRACKINGS: TokenOption[] = [
  { id: "normal", title: "Normal", value: "normal" }, // 0
  { id: "tight", title: "Tight", value: "-0.025em" }, // 1
  { id: "tighter", title: "Tighter", value: "-0.05em" }, // 2
];

/**
 * --heading-scale: how far the heading sizes (text-display, text-title, text-subtitle)
 * grow on wide screens. It multiplies their maximum and how fast they grow; their
 * phone size stays the same, so long words keep fitting. "default" is the default.
 */
export const HEADING_SCALES: TokenOption[] = [
  { id: "default", title: "Default", value: "1" }, // 0
  { id: "compact", title: "Compact", value: "0.875" }, // 1
  { id: "large", title: "Large", value: "1.15" }, // 2
];

/**
 * --surface-shadow of cards and card-like panels: Tailwind's shadow-sm, shadow-md
 * and shadow-lg sizes, plus none (the default). The color is --shadow-color:
 * the gray's alpha step 4 in light mode, as in Radix's examples, and black in
 * dark mode. Fill and border are not theme options: each block sets them in
 * its own classes.
 */
export const SHADOWS: TokenOption[] = [
  { id: "none", title: "None", value: "0 0 #0000" }, // 0
  { id: "small", title: "Small", value: "0 1px 3px 0 var(--shadow-color), 0 1px 2px -1px var(--shadow-color)" }, // 1
  { id: "medium", title: "Medium", value: "0 4px 6px -1px var(--shadow-color), 0 2px 4px -2px var(--shadow-color)" }, // 2
  { id: "large", title: "Large", value: "0 10px 15px -3px var(--shadow-color), 0 4px 6px -4px var(--shadow-color)" }, // 3
];

/** A field style: the amounts and corners it sets, the same in light and dark mode. */
export interface FieldStyleOption {
  id: string;
  title: string;
  tokens: Record<string, string>;
}

/**
 * How inputs, selects and textareas look. Every style keeps a 1px border
 * (--border-width-control), so fields never change size; a style only decides
 * how much they are filled (--field-fill), how much of that fill is
 * --field-surface instead of --field (--field-fill-surface), how much of
 * --input colors the top and sides (--field-edge) and the bottom
 * (--field-bottom), and the corners (--radius-field). The colors follow Radix
 * Themes' text fields: --field-surface is Radix's surface color (white at 85%,
 * black at 25% in dark mode), so an outline field stays white on a muted card,
 * and --field is the gray's alpha step 3 of Radix's soft gray variant. Filled
 * keeps the border too, so it uses half of --field, a lighter fill like
 * shadcn's, and the two don't add up to a heavy field. Each
 * style keeps a line or a fill, so a field never disappears, and only
 * Underline has no fill. The amounts are plain numbers, so the mix happens in
 * each field with the colors where it sits: a `dark` section's own --field and
 * --field-surface, or a field's own --input when it is invalid. Light and dark
 * mode differ only in those colors. "outline" is the default.
 */
export const FIELD_STYLES: FieldStyleOption[] = [
  {
    id: "outline",
    title: "Outline",
    tokens: {
      "field-fill": "100%",
      "field-fill-surface": "100%",
      "field-edge": "100%",
      "field-bottom": "100%",
      "radius-field": "var(--radius-control)",
    },
  }, // 0
  {
    id: "filled",
    title: "Filled",
    tokens: {
      "field-fill": "50%",
      "field-fill-surface": "0%",
      "field-edge": "100%",
      "field-bottom": "100%",
      "radius-field": "var(--radius-control)",
    },
  }, // 1
  {
    id: "soft",
    title: "Soft",
    tokens: {
      "field-fill": "100%",
      "field-fill-surface": "0%",
      "field-edge": "0%",
      "field-bottom": "0%",
      "radius-field": "var(--radius-control)",
    },
  }, // 2
  {
    id: "underline",
    title: "Underline",
    tokens: {
      "field-fill": "0%",
      "field-fill-surface": "0%",
      "field-edge": "0%",
      "field-bottom": "100%",
      "radius-field": "0px",
    },
  }, // 3
];

const FALLBACKS: Record<Exclude<FontCategory, "display">, string> = {
  sans: "ui-sans-serif, system-ui, sans-serif",
  serif: "ui-serif, Georgia, serif",
  mono: "ui-monospace, SFMono-Regular, monospace",
};

/** CSS font-family value for a font, ending with a generic fallback. */
export function fontStack(font: FontOption): string {
  const generic = font.category === "display" ? (font.fallback ?? "sans") : font.category;
  return `"${font.family}", ${FALLBACKS[generic]}`;
}

export interface FontPairing {
  name: string;
  /** Font ids. */
  heading: string;
  body: string;
}

/**
 * Suggested heading + body combinations for the theme builder. Not part of
 * theme ids, so this list can change freely.
 */
export const FONT_PAIRINGS: FontPairing[] = [
  { name: "Inter", heading: "inter", body: "inter" },
  { name: "Space Grotesk + Manrope", heading: "space-grotesk", body: "manrope" },
  { name: "Playfair Display + Source Sans 3", heading: "playfair-display", body: "source-sans-3" },
  { name: "Instrument Serif + Instrument Sans", heading: "instrument-serif", body: "instrument-sans" },
  { name: "Lora + Figtree", heading: "lora", body: "figtree" },
];
