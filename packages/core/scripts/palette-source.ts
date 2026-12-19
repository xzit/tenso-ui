/**
 * Source of src/palette.ts, built from the sRGB scales of @radix-ui/colors (a
 * devDependency of this package, pinned so the output never moves on its own),
 * converted to OKLCH. scripts/write-palette.ts writes it (`pnpm palette` from
 * the root) and test/palette.test.ts checks palette.ts still matches it, so a
 * hand edit fails the tests. After changing the Radix version or SCALE_ORDER,
 * run `pnpm palette`, then `pnpm build`, and commit palette.ts.
 *
 * The conversion is Björn Ottosson's sRGB → OKLab
 * (https://bottosson.github.io/posts/oklab/), with the full-precision matrices
 * of his 2021 revision (the ones culori uses), written out here so the
 * package stays free of a color library. The rounded matrices of the original
 * post change the last digit of a few values, so keep these. Numbers are rounded for CSS:
 * lightness and chroma to 4 decimals, hue to 2, alpha to 3. A color whose
 * chroma rounds to 0 gets hue 0, since its hue is "none".
 */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const radix: Record<string, Record<string, string>> = require("@radix-ui/colors");
export const RADIX_VERSION: string = require("@radix-ui/colors/package.json").version;

/**
 * Scales written to palette.ts, in this order: the six grays, then the colors
 * in Radix's hue order. The theme catalog picks from them by key, so the order
 * here only affects the file, not theme ids.
 */
export const SCALE_ORDER = [
  "gray",
  "mauve",
  "slate",
  "sage",
  "olive",
  "sand",
  "gold",
  "bronze",
  "brown",
  "yellow",
  "amber",
  "orange",
  "tomato",
  "red",
  "ruby",
  "crimson",
  "pink",
  "plum",
  "purple",
  "violet",
  "iris",
  "indigo",
  "blue",
  "cyan",
  "teal",
  "jade",
  "green",
  "grass",
  "lime",
  "mint",
  "sky",
];

/** Parses "#rrggbb", "#rrggbbaa" or "rgba(r, g, b, a)" into 0-255 channels and a 0-1 alpha. */
function parseColor(value: string): { rgb: [number, number, number]; alpha: number } {
  const hex = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(value);
  if (hex) {
    const n = parseInt(hex[1]!, 16);
    return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], alpha: hex[2] ? parseInt(hex[2], 16) / 255 : 1 };
  }
  const rgba = /^rgba?\(([^)]+)\)$/.exec(value);
  if (rgba) {
    const [r, g, b, a = "1"] = rgba[1]!.split(",").map((part) => part.trim());
    return { rgb: [Number(r), Number(g), Number(b)], alpha: Number(a) };
  }
  throw new Error(`Unsupported color "${value}"`);
}

function toLinear(channel: number) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** sRGB channels (0-255) → OKLCH [lightness 0-1, chroma, hue in degrees]. */
function srgbToOklch([r8, g8, b8]: [number, number, number]): [number, number, number] {
  const [r, g, b] = [toLinear(r8), toLinear(g8), toLinear(b8)];
  const l = Math.cbrt(0.4122214694707629 * r + 0.5363325372617349 * g + 0.0514459932675022 * b);
  const m = Math.cbrt(0.2119034958178251 * r + 0.6806995506452344 * g + 0.1073969535369406 * b);
  const s = Math.cbrt(0.0883024591900564 * r + 0.2817188391361215 * g + 0.6299787016738222 * b);
  const L = 0.210454268309314 * l + 0.7936177747023054 * m - 0.0040720430116193 * s;
  const A = 1.9779985324311684 * l - 2.4285922420485799 * m + 0.450593709617411 * s;
  const B = 0.0259040424655478 * l + 0.7827717124575296 * m - 0.8086757549230774 * s;
  const hue = (Math.atan2(B, A) * 180) / Math.PI;
  return [L, Math.hypot(A, B), hue < 0 ? hue + 360 : hue];
}

/** Rounds and drops trailing zeros, as CSS reads them ("0.5", "0", not "0.5000" or "-0"). */
function round(value: number, decimals: number) {
  const rounded = Number(value.toFixed(decimals));
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

/** One Radix color as an OKLCH string. */
export function toOklch(value: string): string {
  const { rgb, alpha } = parseColor(value);
  const [L, C, H] = srgbToOklch(rgb);
  const chroma = round(C, 4);
  const hue = chroma === "0" ? "0" : round(H, 2);
  const lch = `${round(L, 4)} ${chroma} ${hue}`;
  return alpha < 1 ? `oklch(${lch} / ${round(alpha, 3)})` : `oklch(${lch})`;
}

/** The twelve steps of a Radix export such as `blueDarkA` (keys blueA1 … blueA12), in order. */
function steps(exportName: string): string[] {
  const scale = radix[exportName];
  if (!scale) throw new Error(`@radix-ui/colors has no "${exportName}" export`);
  const values = Object.values(scale);
  if (values.length !== 12) throw new Error(`"${exportName}" has ${values.length} steps, not 12`);
  return values.map(toOklch);
}

function array(values: string[], indent: string) {
  return `[\n${values.map((value) => `${indent}  "${value}",`).join("\n")}\n${indent}]`;
}

function scaleEntry(name: string) {
  const modes = {
    light: steps(name),
    lightAlpha: steps(`${name}A`),
    dark: steps(`${name}Dark`),
    darkAlpha: steps(`${name}DarkA`),
  };
  const body = Object.entries(modes)
    .map(([mode, values]) => `    ${mode}: ${array(values, "    ")},`)
    .join("\n");
  return `  ${name}: {\n${body}\n  },`;
}

const header = `/**
 * Radix Colors scales (https://github.com/radix-ui/colors, @radix-ui/colors
 * ${RADIX_VERSION}). Copyright (c) 2021 Radix, MIT License; see THIRD_PARTY_NOTICES.md.
 * Values are the sRGB scales converted to OKLCH (lightness 0 to 1, "none"
 * hue as 0); the Display P3 versions are left out, since clipping them on sRGB
 * screens would move the text steps that Radix's contrast targets rely on.
 *
 * Generated by scripts/write-palette.ts (\`pnpm palette\`) from scripts/palette-source.ts.
 * Don't edit by hand: test/palette.test.ts fails when this file and the script disagree.
 *
 * Every scale has twelve steps, each with one job (Radix's own guide):
 * 1-2 app and subtle backgrounds, 3-5 component backgrounds (normal, hover,
 * pressed or selected), 6-8 borders (non-interactive, interactive, stronger
 * and focus rings), 9-10 solid backgrounds and their hover, 11-12 low- and
 * high-contrast text. On step 2, step 11 reaches APCA Lc 60 and step 12
 * Lc 75 (Lc 90 on the grays).
 * Each step also has an alpha version that looks the same over the scale's
 * background, for things that sit on other colors.
 *
 * Radix Colors aren't meant to be changed: a brand of its own goes in as an
 * extra scale next to them.
 */`;

/** The full text of src/palette.ts. */
export function paletteSource(): string {
  return `${header}

export const SCALE_STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type ScaleStep = (typeof SCALE_STEPS)[number];

/** One Radix scale: twelve steps, solid and alpha, for light and dark mode. Index 0 is step 1. */
export interface RadixScale {
  light: string[];
  lightAlpha: string[];
  dark: string[];
  darkAlpha: string[];
}

/** Gray scales first (gray, mauve, slate, sage, olive, sand), then the colors in Radix's hue order. */
export const SCALES: Record<string, RadixScale> = {
${SCALE_ORDER.map(scaleEntry).join("\n")}
};

/** White and black overlays. They don't change between light and dark mode. */
export const WHITE_ALPHA: string[] = ${array(steps("whiteA"), "")};

export const BLACK_ALPHA: string[] = ${array(steps("blackA"), "")};
`;
}

/**
 * Scales the custom palette generator matches colors against, as Radix's own
 * generator does (radix-ui/website, components/generate-radix-colors.tsx):
 * the six grays, then the colors in the order it lists them. Gold and bronze
 * aren't among them.
 */
export const GENERATOR_SCALES = [
  "gray",
  "mauve",
  "slate",
  "sage",
  "olive",
  "sand",
  "tomato",
  "red",
  "ruby",
  "crimson",
  "pink",
  "plum",
  "purple",
  "violet",
  "iris",
  "indigo",
  "blue",
  "cyan",
  "teal",
  "jade",
  "green",
  "grass",
  "brown",
  "orange",
  "sky",
  "mint",
  "lime",
  "yellow",
  "amber",
];

/** The twelve Display P3 steps of a Radix export such as `blueDarkP3`, as Radix writes them. */
function p3Steps(exportName: string): string[] {
  const scale = radix[exportName];
  if (!scale) throw new Error(`@radix-ui/colors has no "${exportName}" export`);
  const values = Object.values(scale);
  if (values.length !== 12) throw new Error(`"${exportName}" has ${values.length} steps, not 12`);
  return values;
}

/** The full text of src/palette-p3.ts. */
export function paletteP3Source(): string {
  const entries = GENERATOR_SCALES.map((name) => {
    const body = [
      `    light: ${array(p3Steps(`${name}P3`), "    ")},`,
      `    dark: ${array(p3Steps(`${name}DarkP3`), "    ")},`,
    ].join("\n");
    return `  ${name}: {\n${body}\n  },`;
  }).join("\n");
  return `/**
 * Radix Colors scales in Display P3 (https://github.com/radix-ui/colors,
 * @radix-ui/colors ${RADIX_VERSION}). Copyright (c) 2021 Radix, MIT License; see THIRD_PARTY_NOTICES.md.
 * The solid steps exactly as Radix exports them: the scales Radix's custom
 * palette generator matches a color against (radix-custom-palette.ts). Theme
 * tokens never use them directly.
 *
 * Generated by scripts/write-palette.ts (\`pnpm palette\`) from scripts/palette-source.ts.
 * Don't edit by hand: test/palette.test.ts fails when this file and the script disagree.
 */

/** Light and dark solid steps of each scale. Index 0 is step 1. */
export const P3_SCALES: Record<string, { light: string[]; dark: string[] }> = {
${entries}
};

/** Gray scales first, then the colors, in the order Radix's generator lists them. */
export const GENERATOR_SCALE_KEYS = ${array(GENERATOR_SCALES, "")} as const;
`;
}
