/**
 * A theme is a map of raw CSS variables to values for light mode and,
 * optionally, dark mode. Keys match the token layer
 * (packages/core/src/tokens.ts), such as primary or font-heading, without
 * the "--" prefix.
 */
export type ThemeTokens = Record<string, string>;

/**
 * Theme fonts are Fontsource packages, because "tenso theme use" installs
 * them with the project's package manager.
 */
export const FONT_PACKAGE_PATTERN = /^@fontsource(-variable)?\/[a-z0-9-]+$/;

export interface ThemeDefinition {
  /** The theme id names the theme: themes have no other name. See describeTheme for its picks. */
  id: string;
  light: ThemeTokens;
  dark?: ThemeTokens;
  /** Fontsource packages to install and import for the theme's fonts. */
  fonts?: string[];
}
