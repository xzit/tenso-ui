/** Hex colors, the way custom colors are written in theme picks, the CLI and theme ids. */

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** True for "#rgb" or "#rrggbb", with or without the "#". */
export function isHexColor(value: string): boolean {
  return HEX_PATTERN.test(value.trim());
}

/** Normalizes a hex color to lowercase "#rrggbb". Throws on anything else. */
export function normalizeHex(value: string): string {
  const match = HEX_PATTERN.exec(value.trim());
  if (!match) throw new Error(`"${value}" isn't a hex color. Use #rrggbb.`);
  const digits = match[1]!.toLowerCase();
  return `#${digits.length === 3 ? [...digits].map((digit) => digit + digit).join("") : digits}`;
}
