import { themeCss as cssOfTheme, themeFromId } from "@tenso-ui/core";

/** The CSS that `tenso theme use` writes for a theme id, for people who paste it by hand. */
export function themeCss(id: string): string {
  return cssOfTheme(themeFromId(id));
}
