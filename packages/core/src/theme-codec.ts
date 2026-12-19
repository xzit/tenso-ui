import Sqids from "sqids";
import { PRESET_ALPHABET, PRESET_MIN_LENGTH } from "./preset.js";
import { isHexColor, normalizeHex } from "./color.js";
import {
  BASE_COLORS,
  customThemeColor,
  themeColorTokens,
  FIELD_STYLES,
  FONTS,
  fontStack,
  grayScaleOf,
  HEADING_SCALES,
  HEADING_TRACKINGS,
  HEADING_WEIGHTS,
  RADII,
  SHADOWS,
  THEME_COLORS,
  type BaseColorOption,
  type ColorOption,
  type FieldStyleOption,
  type FontOption,
  type RadiusOption,
  type TokenOption,
} from "./theme-catalog.js";
import type { ThemeDefinition } from "./theme.js";
import { DARK_SELECTOR, LIGHT_SELECTOR } from "./tokens.js";

/**
 * Theme ids: a theme picked from the catalog, encoded with sqids into a short
 * code like "Xk92Lm". The numbers are
 *
 *   [formatVersion, baseColor, themeColor, bodyFont, headingFont,
 *    radius, fields, headingWeight, shadow, headingTracking, headingScale]
 *
 * each an index into its catalog list. themeColor and headingFont are stored
 * as index + 1, with 0 meaning "none": no theme color (the primary scale comes
 * from the base color's gray) and no heading font (headings use the body font). baseColor 0 is Auto: the gray Radix pairs with the theme color.
 *
 * A custom theme color (a hex color) is stored in themeColor as
 * CUSTOM_COLOR_OFFSET + the color as a number (#6e56cf is 1000 + 0x6e56cf),
 * so THEME_COLORS can grow to 999 entries without meeting it. It makes an id
 * about three characters longer.
 *
 * After the colors and fonts, the options go from the most often changed to
 * the least (radius, fields, heading weight, shadow, letter spacing, heading
 * size), so most ids stop early. Everything after
 * headingFont is optional and defaults to index 0. Trailing zeros are left out
 * when encoding, so ids that keep them at their defaults stay short; each field
 * before the last non-default one adds about two characters.
 *
 * Same alphabet and minimum length as page presets. Changing them, the field
 * order or the sqids version changes every theme id already shared. A new
 * field goes at the end with index 0 as the default, so older ids decode the
 * same; only a change that can't keep that needs a new THEME_FORMAT_VERSION.
 */
export const THEME_FORMAT_VERSION = 1;

/** Where hex colors start in the themeColor field of a theme id. Catalog indexes stay below it. */
export const CUSTOM_COLOR_OFFSET = 1000;

const isEncodedHex = (value: number) => value >= CUSTOM_COLOR_OFFSET && value <= CUSTOM_COLOR_OFFSET + 0xffffff;

const sqids = new Sqids({ alphabet: PRESET_ALPHABET, minLength: PRESET_MIN_LENGTH });

/** A theme as catalog ids. Leave out `color` or `heading` for "none". */
export interface ThemeSelection {
  base: string;
  /** A theme color id, or a hex color ("#6e56cf") for a custom one. */
  color?: string;
  body: string;
  heading?: string;
  radius: string;
  /** Default "semibold". */
  headingWeight?: string;
  /** Default "default". */
  headingScale?: string;
  /** Default "normal". */
  headingTracking?: string;
  /** Default "none". */
  shadow?: string;
  /** How inputs, selects and textareas look. Default "outline". */
  fields?: string;
}

/** Index of the first optional field; trailing zeros from here on are dropped. */
const OPTIONAL_FROM = 5;
const FIELD_COUNT = 11;

function canonical(numbers: number[]) {
  const trimmed = [...numbers];
  while (trimmed.length > OPTIONAL_FROM && trimmed.at(-1) === 0) trimmed.pop();
  return trimmed;
}

/** The default look: Auto gray (pure gray), no theme color, Inter for everything, medium radius. */
export const DEFAULT_THEME: ThemeSelection = { base: "auto", body: "inter", radius: "medium" };

function indexOf<T extends { id: string }>(list: T[], id: string, label: string, hex = false) {
  const index = list.findIndex((entry) => entry.id === id);
  if (index < 0) {
    const ids = list.map((entry) => entry.id).join(", ");
    throw new Error(`Unknown ${label} "${id}". Use ${hex ? "a hex color or " : ""}one of: ${ids}.`);
  }
  return index;
}

/** The themeColor field: 0 for none, a catalog index + 1, or a hex color past CUSTOM_COLOR_OFFSET. */
function themeColorNumber(color: string | undefined) {
  if (!color) return 0;
  if (isHexColor(color)) return CUSTOM_COLOR_OFFSET + parseInt(normalizeHex(color).slice(1), 16);
  return indexOf(THEME_COLORS, color, "theme color", true) + 1;
}

function at<T>(list: T[], index: number | undefined, label: string): T {
  const value = index === undefined ? undefined : list[index];
  if (value === undefined) throw new Error(`Invalid theme id: no ${label} at index ${index}.`);
  return value;
}

/** Encodes a selection into a theme id. */
export function encodeThemeId(selection: ThemeSelection): string {
  const numbers = [
    THEME_FORMAT_VERSION,
    indexOf(BASE_COLORS, selection.base, "base color"),
    themeColorNumber(selection.color),
    indexOf(FONTS, selection.body, "font"),
    selection.heading ? indexOf(FONTS, selection.heading, "font") + 1 : 0,
    indexOf(RADII, selection.radius, "radius"),
    selection.fields ? indexOf(FIELD_STYLES, selection.fields, "field style") : 0,
    selection.headingWeight ? indexOf(HEADING_WEIGHTS, selection.headingWeight, "heading weight") : 0,
    selection.shadow ? indexOf(SHADOWS, selection.shadow, "shadow") : 0,
    selection.headingTracking ? indexOf(HEADING_TRACKINGS, selection.headingTracking, "heading tracking") : 0,
    selection.headingScale ? indexOf(HEADING_SCALES, selection.headingScale, "heading scale") : 0,
  ];
  return sqids.encode(canonical(numbers));
}

interface ResolvedSelection {
  base: BaseColorOption;
  color?: ColorOption;
  radius: RadiusOption;
  body: FontOption;
  heading?: FontOption;
  headingWeight: TokenOption;
  headingTracking: TokenOption;
  shadow: TokenOption;
  headingScale: TokenOption;
  fields: FieldStyleOption;
}

function resolveId(id: string): ResolvedSelection {
  const trimmed = id.trim();
  const invalid = new Error(`Invalid theme id "${id}".`);
  if (trimmed.length < PRESET_MIN_LENGTH || [...trimmed].some((char) => !PRESET_ALPHABET.includes(char))) throw invalid;
  const numbers = sqids.decode(trimmed);
  if (numbers.length < OPTIONAL_FROM || numbers.length > FIELD_COUNT || sqids.encode(canonical(numbers)) !== trimmed)
    throw invalid;
  const [version, base, color, body, heading, radius = 0, fields = 0, weight = 0, shadow = 0, tracking = 0, scale = 0] =
    numbers as number[] as [
      number,
      number,
      number,
      number,
      number,
      number?,
      number?,
      number?,
      number?,
      number?,
      number?,
    ];
  if (version < 1) throw invalid;
  if (version > THEME_FORMAT_VERSION) {
    throw new Error(
      `Theme id "${id}" uses theme format ${version}, newer than this version of tenso/ui knows. Update the CLI.`,
    );
  }
  return {
    base: at(BASE_COLORS, base, "base color"),
    color:
      color === 0
        ? undefined
        : isEncodedHex(color)
          ? customThemeColor(`#${(color - CUSTOM_COLOR_OFFSET).toString(16).padStart(6, "0")}`)
          : at(THEME_COLORS, color - 1, "theme color"),
    radius: at(RADII, radius, "radius"),
    body: at(FONTS, body, "font"),
    heading: heading === 0 ? undefined : at(FONTS, heading - 1, "font"),
    headingWeight: at(HEADING_WEIGHTS, weight, "heading weight"),
    headingTracking: at(HEADING_TRACKINGS, tracking, "heading tracking"),
    shadow: at(SHADOWS, shadow, "shadow"),
    headingScale: at(HEADING_SCALES, scale, "heading scale"),
    fields: at(FIELD_STYLES, fields, "field style"),
  };
}

/** Decodes a theme id back to catalog ids. Throws on ids that aren't from this catalog. */
export function decodeThemeId(id: string): ThemeSelection {
  const resolved = resolveId(id);
  return {
    base: resolved.base.id,
    ...(resolved.color && { color: resolved.color.id }),
    radius: resolved.radius.id,
    body: resolved.body.id,
    ...(resolved.heading && { heading: resolved.heading.id }),
    ...(resolved.headingWeight !== HEADING_WEIGHTS[0] && { headingWeight: resolved.headingWeight.id }),
    ...(resolved.headingTracking !== HEADING_TRACKINGS[0] && { headingTracking: resolved.headingTracking.id }),
    ...(resolved.shadow !== SHADOWS[0] && { shadow: resolved.shadow.id }),
    ...(resolved.headingScale !== HEADING_SCALES[0] && { headingScale: resolved.headingScale.id }),
    ...(resolved.fields !== FIELD_STYLES[0] && { fields: resolved.fields.id }),
  };
}

function build(id: string, selection: ResolvedSelection): ThemeDefinition {
  const { base, color, radius, body } = selection;
  const heading = selection.heading ?? body;
  const colors = themeColorTokens(base, color);
  return {
    id,
    light: {
      ...colors.light,
      "radius-factor": radius.factor,
      "radius-full": radius.full,
      "font-heading": fontStack(heading),
      "font-body": fontStack(body),
      "surface-shadow": selection.shadow.value,
      ...selection.fields.tokens,
      // A single-weight font would be faux-bolded, so its headings stay at 400.
      "heading-weight": heading.singleWeight ? "400" : selection.headingWeight.value,
      "heading-tracking": selection.headingTracking.value,
      "heading-scale": selection.headingScale.value,
    },
    // Written in both blocks so --shadow-color resolves again in light and dark sections.
    dark: { ...colors.dark, "surface-shadow": selection.shadow.value },
    fonts: [...new Set([heading.package, body.package])],
  };
}

/** Resolves a selection to a full ThemeDefinition (light + dark). */
export function themeFromSelection(selection: ThemeSelection): ThemeDefinition {
  const id = encodeThemeId(selection);
  return build(id, resolveId(id));
}

/**
 * Resolves a theme id straight to a ThemeDefinition, with no network or
 * database, so "tenso theme use <id>" works offline for catalog themes.
 */
export function themeFromId(id: string): ThemeDefinition {
  return build(id.trim(), resolveId(id));
}

/** One pick of a theme, ready to print: its label on /themes, its value, and whether it is the default. */
export interface ThemePickRow {
  key: keyof ThemeSelection;
  label: string;
  value: string;
  isDefault: boolean;
}

/**
 * Every pick of a theme, in the order of the theme id and the Theming docs,
 * with the labels /themes uses. Themes have no names (the id names them), so
 * this is how the CLI tells what a theme is.
 */
export function describeTheme(id: string): ThemePickRow[] {
  const theme = resolveId(id);
  const gray = BASE_COLORS.find((option) => option.scale === grayScaleOf(theme.base, theme.color))!;
  const heading = theme.heading ?? theme.body;
  const row = (key: keyof ThemeSelection, label: string, value: string, isDefault: boolean) => ({
    key,
    label,
    value,
    isDefault,
  });
  return [
    row(
      "base",
      "Base color",
      theme.base.scale ? theme.base.title : `${theme.base.title} (${gray.title})`,
      theme.base === BASE_COLORS[0],
    ),
    row(
      "color",
      "Theme color",
      !theme.color ? "None" : theme.color.hex ? `${theme.color.title} (custom)` : theme.color.title,
      !theme.color,
    ),
    row("body", "Body font", theme.body.name, theme.body.id === DEFAULT_THEME.body),
    row("heading", "Heading font", theme.heading ? theme.heading.name : "Same as body", !theme.heading),
    row("radius", "Radius", theme.radius.title, theme.radius === RADII[0]),
    row("fields", "Fields", theme.fields.title, theme.fields === FIELD_STYLES[0]),
    row(
      "headingWeight",
      "Heading weight",
      // A single-weight font keeps its one weight whatever the pick (see build).
      heading.singleWeight ? "Regular (the font has one weight)" : theme.headingWeight.title,
      theme.headingWeight === HEADING_WEIGHTS[0],
    ),
    row("shadow", "Shadow", theme.shadow.title, theme.shadow === SHADOWS[0]),
    row(
      "headingTracking",
      "Heading tracking",
      theme.headingTracking.title,
      theme.headingTracking === HEADING_TRACKINGS[0],
    ),
    row("headingScale", "Heading size", theme.headingScale.title, theme.headingScale === HEADING_SCALES[0]),
  ];
}

/**
 * The CSS that `tenso theme use` writes for a theme, for people who paste it
 * by hand: the font imports, then the light and dark variables (with the
 * selectors that also serve `light` and `dark` sections) in the base layer,
 * like the token layer, so a block's own utilities still win.
 */
export function themeCss(theme: ThemeDefinition): string {
  const block = (selector: string, tokens: Record<string, string> = {}) =>
    `  ${selector} {\n${Object.entries(tokens)
      .map(([name, value]) => `    --${name}: ${value};`)
      .join("\n")}\n  }`;
  const imports = (theme.fonts ?? []).map((font) => `@import "${font}";`).join("\n");
  const layer = `@layer base {\n${block(LIGHT_SELECTOR, theme.light)}\n\n${block(DARK_SELECTOR, theme.dark)}\n}`;
  return [imports, layer].filter(Boolean).join("\n\n");
}
