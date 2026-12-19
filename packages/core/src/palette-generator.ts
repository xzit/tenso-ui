import Color from "colorjs.io";
import { normalizeHex } from "./color.js";
import { SCALES } from "./palette.js";
import { generateRadixColors } from "./radix-custom-palette.js";

/**
 * Custom theme colors, made by Radix's own custom palette generator
 * (radix-custom-palette.ts). Only the theme color can be custom: the gray
 * stays one of Radix's published scales and the page stays as it is with a
 * catalog color (white, and the gray's step 1 in dark mode). The generator
 * gets that page as its background, so switching between a catalog color and
 * a custom one never moves the page. Radix's accent scale depends only on the
 * accent and the background (the gray only when the accent is pure black or
 * white), so it is the scale radix-ui.com/colors/custom gives for the same
 * accent and background.
 */

export type ColorMode = "light" | "dark";

/** The six Radix grays. */
export const GRAY_SCALE_KEYS = ["gray", "mauve", "slate", "sage", "olive", "sand"] as const;

const toHex = (color: string) => new Color(color).to("srgb").toString({ format: "hex", collapse: false });

/** The page a theme has with this gray: white in light mode, the gray's step 1 in dark mode. */
export function pageHex(grayScale: string, mode: ColorMode): string {
  return mode === "light" ? "#ffffff" : toHex(SCALES[grayScale]!.dark[0]!);
}

export interface CustomAccentScale {
  /** Twelve sRGB hex colors; step 9 is the custom color. */
  solid: string[];
  /** Twelve hex colors with alpha that look like the solid ones over the page. */
  alpha: string[];
  /** The text color on step 9, as Radix's generator picks it. */
  contrast: string;
}

/**
 * The primary scale of a custom theme color for one mode, on the page of the
 * theme's gray. Hex values as the generator writes them, spelled out in full
 * ("#fff" as "#ffffff").
 */
export function customAccentScale(hex: string, grayScale: string, mode: ColorMode): CustomAccentScale {
  const result = generateRadixColors({
    appearance: mode,
    accent: normalizeHex(hex),
    gray: toHex(SCALES[grayScale]!.light[8]!),
    background: pageHex(grayScale, mode),
  });
  return {
    solid: result.accentScale.map(normalizeHex),
    alpha: result.accentScaleAlpha,
    contrast: normalizeHex(result.accentContrast),
  };
}

/**
 * The Radix gray closest in hue to a color, the gray Radix would pair with it:
 * Auto's choice for a custom theme color. A colorful color takes the gray of
 * the catalog color closest in hue (`pairs`: the catalog colors with their
 * grays). A nearly gray one takes the tinted gray closest in hue, and one with
 * no hue at all (black, white, pure grays) takes pure gray, as Auto does with
 * no theme color.
 */
export function closestGrayScale(hex: string, pairs: { id: string; gray: string }[]): string {
  const color = new Color(normalizeHex(hex)).to("oklch");
  const chroma = color.coords[1] ?? 0;
  const hue = color.coords[2];
  if (chroma < 0.005 || hue === null || hue === undefined || Number.isNaN(hue)) return "gray";
  const hueDistance = (scale: string) => {
    const other = new Color(SCALES[scale]!.light[8]!).to("oklch").coords[2]!;
    const delta = Math.abs(hue - other);
    return Math.min(delta, 360 - delta);
  };
  if (chroma < 0.03) {
    return GRAY_SCALE_KEYS.filter((key) => key !== "gray").reduce((best, key) =>
      hueDistance(key) < hueDistance(best) ? key : best,
    );
  }
  return pairs.reduce((best, pair) => (hueDistance(pair.id) < hueDistance(best.id) ? pair : best)).gray;
}
