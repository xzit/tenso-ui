import {
  BASE_COLORS,
  FIELD_STYLES,
  FONTS,
  HEADING_SCALES,
  HEADING_TRACKINGS,
  HEADING_WEIGHTS,
  RADII,
  SHADOWS,
  THEME_COLORS,
} from "./theme-catalog.js";
import { DEFAULT_THEME, encodeThemeId, type ThemeSelection } from "./theme-codec.js";

/**
 * Styles: named starting points on /themes, in "tenso theme create --style"
 * and in the MCP server. A style only fills in the theme options, so picking
 * one produces an ordinary theme id and nothing else. Not part of theme ids,
 * so this list can change freely.
 */
export interface ThemeStyle {
  name: string;
  /** What kind of site it suits, so people and agents can pick one. */
  description: string;
  selection: ThemeSelection;
}

export const THEME_STYLES: ThemeStyle[] = [
  {
    name: "Default",
    description: "The neutral wireframe look: pure gray, Inter, medium corners.",
    selection: DEFAULT_THEME,
  },
  {
    name: "Modern",
    description: "Software and startup sites: cool tint, tight geometric headings, soft shadows.",
    selection: {
      base: "mauve",
      color: "iris",
      heading: "sora",
      body: "geist",
      radius: "large",
      headingTracking: "tighter",
      shadow: "medium",
    },
  },
  {
    name: "Corporate",
    description: "Firms, consultancies and institutions: serif headings, small corners.",
    selection: {
      base: "gray",
      color: "blue",
      heading: "libre-baskerville",
      body: "libre-franklin",
      radius: "small",
      headingWeight: "medium",
      shadow: "small",
    },
  },
  {
    name: "Fintech",
    description: "Finance and data products: compact headings, filled fields, crisp mint accent.",
    selection: {
      base: "slate",
      color: "mint",
      body: "red-hat-text",
      heading: "schibsted-grotesk",
      radius: "medium",
      headingTracking: "tight",
      headingScale: "compact",
      shadow: "small",
      fields: "filled",
    },
  },
  {
    name: "Editorial",
    description: "Magazines, blogs and portfolios: large serif headings, square corners, no accent color.",
    selection: {
      base: "slate",
      body: "instrument-sans",
      heading: "instrument-serif",
      radius: "none",
      headingTracking: "tight",
      headingScale: "large",
    },
  },
  {
    name: "Studio",
    description: "Agencies and creative studios: bold oversized headings, violet accent.",
    selection: {
      base: "gray",
      color: "violet",
      body: "work-sans",
      heading: "epilogue",
      radius: "small",
      headingWeight: "bold",
      headingTracking: "tighter",
      headingScale: "large",
      fields: "soft",
    },
  },
  {
    name: "Care",
    description: "Health, therapy and wellbeing: calm teal, very legible text, rounded corners.",
    selection: {
      base: "slate",
      color: "teal",
      body: "atkinson-hyperlegible-next",
      heading: "lora",
      radius: "large",
      headingWeight: "medium",
      shadow: "small",
    },
  },
  {
    name: "Playful",
    description: "Kids, games and friendly brands: pill controls, bold display headings, big shadows.",
    selection: {
      base: "sand",
      color: "crimson",
      body: "nunito",
      heading: "bricolage-grotesque",
      radius: "full",
      headingWeight: "bold",
      shadow: "large",
      fields: "soft",
    },
  },
  {
    name: "Luxury",
    description: "Fashion, jewelry and premium goods: Didone headings, gold accent, underline fields.",
    selection: {
      base: "mauve",
      color: "gold",
      body: "jost",
      heading: "bodoni-moda",
      radius: "none",
      headingWeight: "medium",
      headingScale: "large",
      fields: "underline",
    },
  },
  {
    name: "Active",
    description: "Sports, fitness and energetic brands: lime accent, pill controls, bold headings.",
    selection: {
      base: "sage",
      color: "lime",
      heading: "syne",
      body: "outfit",
      radius: "full",
      headingWeight: "bold",
      fields: "soft",
    },
  },
  {
    name: "Bistro",
    description: "Restaurants, cafes and food: classic serif headings, tomato accent.",
    selection: {
      base: "olive",
      color: "tomato",
      body: "karla",
      heading: "playfair-display",
      radius: "medium",
      shadow: "medium",
      fields: "filled",
    },
  },
  {
    name: "Terminal",
    description: "Developer tools and technical products: monospace headings, amber accent.",
    selection: {
      base: "olive",
      color: "amber",
      body: "space-grotesk",
      heading: "jetbrains-mono",
      radius: "small",
      headingWeight: "medium",
      headingScale: "compact",
      fields: "filled",
    },
  },
  {
    name: "Organic",
    description: "Natural, healthy and handmade goods: soft serif headings, green accent.",
    selection: {
      base: "sand",
      color: "grass",
      body: "dm-sans",
      heading: "fraunces",
      radius: "medium",
      headingWeight: "medium",
      fields: "filled",
    },
  },
  {
    name: "Brutalist",
    description: "Bold statements and events: condensed display headings, yellow, square corners.",
    selection: {
      base: "gray",
      color: "yellow",
      body: "archivo",
      heading: "big-shoulders-display",
      radius: "none",
      headingWeight: "bold",
      headingScale: "large",
    },
  },
  {
    name: "Vintage",
    description: "Heritage, leather and craft brands: slab headings, brown accent, strong shadows.",
    selection: {
      base: "olive",
      color: "brown",
      body: "figtree",
      heading: "besley",
      radius: "small",
      headingWeight: "bold",
      shadow: "large",
      fields: "underline",
    },
  },
];

/** Finds a style by name, ignoring case. */
export function findThemeStyle(name: string): ThemeStyle | undefined {
  const wanted = name.trim().toLowerCase();
  return THEME_STYLES.find((style) => style.name.toLowerCase() === wanted);
}

/**
 * Picks for a theme as catalog ids, all optional: a style to start from (the
 * default look when left out) and any options that replace the style's. Pass
 * "none" as color or heading to drop the style's theme color or heading font.
 * `color` also takes a hex color, for a custom theme color.
 */
export interface ThemePicks {
  style?: string;
  base?: string;
  color?: string;
  body?: string;
  heading?: string;
  radius?: string;
  fields?: string;
  headingWeight?: string;
  headingTracking?: string;
  headingScale?: string;
  shadow?: string;
}

const OPTION_KEYS = [
  "base",
  "body",
  "radius",
  "fields",
  "headingWeight",
  "headingTracking",
  "headingScale",
  "shadow",
] as const;

/**
 * Turns picks into a selection and its theme id. Throws with the valid ids
 * when a style or an option isn't in the catalog.
 */
export function buildTheme(picks: ThemePicks): { id: string; selection: ThemeSelection; style?: string } {
  const style = picks.style === undefined ? undefined : findThemeStyle(picks.style);
  if (picks.style !== undefined && !style) {
    throw new Error(
      `Unknown style "${picks.style}". Use one of: ${THEME_STYLES.map((entry) => entry.name).join(", ")}.`,
    );
  }
  const selection: ThemeSelection = { ...(style?.selection ?? DEFAULT_THEME) };
  // Ids are lowercase and kebab-case; accept "Inter" or "Space Grotesk" as the style name is accepted in any case.
  const pick = (value: string | undefined) => value?.trim().toLowerCase().replace(/\s+/g, "-");
  for (const key of OPTION_KEYS) {
    const value = pick(picks[key]);
    if (value !== undefined) selection[key] = value;
  }
  for (const key of ["color", "heading"] as const) {
    const value = pick(picks[key]);
    if (value === undefined) continue;
    if (value === "none") delete selection[key];
    else selection[key] = value;
  }
  return { id: encodeThemeId(selection), selection, ...(style && { style: style.name }) };
}

/**
 * Every theme option as plain data, in catalog order: what /themes offers,
 * for the CLI's "theme options" and the MCP server, with the default of each
 * option under `defaults` (no color and no heading font unless picked).
 */
export function themeOptions() {
  const ids = (list: { id: string; title: string }[]) => list.map(({ id, title }) => ({ id, title }));
  return {
    defaults: {
      ...DEFAULT_THEME,
      fields: FIELD_STYLES[0]!.id,
      headingWeight: HEADING_WEIGHTS[0]!.id,
      headingTracking: HEADING_TRACKINGS[0]!.id,
      headingScale: HEADING_SCALES[0]!.id,
      shadow: SHADOWS[0]!.id,
    },
    /** How to go past the catalog's colors. */
    customColors:
      "color also takes a hex color (#rrggbb), such as a brand color: its scale comes from Radix's custom palette generator, with the color itself on step 9, and auto pairs it with the gray closest in hue.",
    styles: THEME_STYLES.map(({ name, description, selection }) => ({
      name,
      description,
      id: encodeThemeId(selection),
      selection,
    })),
    bases: BASE_COLORS.map(({ id, title }) => ({ id, title })),
    colors: THEME_COLORS.map(({ id, title, gray }) => ({ id, title, autoBase: gray })),
    fonts: FONTS.map(({ id, name, category, singleWeight }) => ({
      id,
      name,
      category,
      ...(singleWeight && { singleWeight }),
    })),
    radii: ids(RADII),
    fields: ids(FIELD_STYLES),
    headingWeights: ids(HEADING_WEIGHTS),
    headingTrackings: ids(HEADING_TRACKINGS),
    headingScales: ids(HEADING_SCALES),
    shadows: ids(SHADOWS),
  };
}
