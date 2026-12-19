import { themeFromId, type ThemeDefinition } from "@tenso-ui/core";

/**
 * Resolves a theme id to its full definition. A theme id holds the picks
 * themselves, so it decodes against the catalog (@tenso-ui/core themeFromId)
 * with no network or server.
 */
export function resolveTheme(id: string): ThemeDefinition {
  try {
    return themeFromId(id);
  } catch (error) {
    // A catalog id from a newer CLI: say so instead of calling it invalid.
    if (error instanceof Error && error.message.includes("Update the CLI")) throw error;
    throw new Error(`"${id}" isn't a valid theme id. Copy an id from https://ui.tenso.co/themes.`);
  }
}

/** The theme editor with a theme loaded, to share or keep tweaking. */
export function themeUrl(id: string): string {
  return `https://ui.tenso.co/themes?theme=${encodeURIComponent(id)}`;
}
