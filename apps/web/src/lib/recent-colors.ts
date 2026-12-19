"use client";

import { isHexColor, normalizeHex } from "@tenso-ui/core";
import { storedValue } from "./stored-value";

/**
 * Custom theme colors used lately, newest first, remembered in localStorage so
 * /themes and /builder share them in this browser. Only for the color picker:
 * nothing here goes into theme ids.
 */
export const RECENT_COLORS_LIMIT = 8;

const EMPTY: string[] = [];

const recentColors = storedValue<string[]>({
  key: "tenso-ui:recent-colors",
  parse: (raw) => {
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return EMPTY;
      return parsed
        .filter((value): value is string => typeof value === "string" && isHexColor(value))
        .map(normalizeHex)
        .slice(0, RECENT_COLORS_LIMIT);
    } catch {
      // Unreadable data counts as no recent colors.
      return EMPTY;
    }
  },
  serialize: JSON.stringify,
  serverValue: EMPTY,
});

/** Puts a color first, without repeats, keeping the newest RECENT_COLORS_LIMIT. */
export function rememberColor(hex: string) {
  if (!isHexColor(hex)) return;
  const color = normalizeHex(hex);
  recentColors.set([color, ...recentColors.get().filter((entry) => entry !== color)].slice(0, RECENT_COLORS_LIMIT));
}

/** The recent custom colors, newest first; empty on the server and until the page mounts. */
export function useRecentColors(): string[] {
  return recentColors.useValue();
}
