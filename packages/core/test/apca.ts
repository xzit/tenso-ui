/**
 * APCA contrast (APCA-W3 0.0.98G, https://github.com/Myndex/apca-w3) for
 * OKLCH strings, the measure Radix Colors designs its text steps for. WCAG 2
 * ratios understate light-on-color pairs such as white on orange 9, so the
 * tests use Lc like Radix does.
 */

/** "oklch(L C H)" or "#rrggbb" (custom palettes) → gamma-encoded sRGB channels, clipped to 0-1. */
function oklchToSrgb(value: string): [number, number, number] {
  const hex = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const n = parseInt(hex[1]!, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const match = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(value);
  if (!match) throw new Error(`Expected an opaque oklch() color, got "${value}"`);
  const [L, C, H] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return linear.map((c) => {
    const x = Math.min(1, Math.max(0, c));
    return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
  }) as [number, number, number];
}

function screenLuminance(value: string) {
  const [r, g, b] = oklchToSrgb(value);
  const y = 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4;
  // Soft clamp near black, as APCA does.
  return y > 0.022 ? y : y + (0.022 - y) ** 1.414;
}

/** Absolute APCA Lc of text on a background, 0 to about 106. */
export function apcaLc(text: string, background: string): number {
  const txt = screenLuminance(text);
  const bg = screenLuminance(background);
  if (Math.abs(bg - txt) < 0.0005) return 0;
  if (bg > txt) {
    const sapc = (bg ** 0.56 - txt ** 0.57) * 1.14;
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  }
  const sapc = (bg ** 0.65 - txt ** 0.62) * 1.14;
  return sapc > -0.1 ? 0 : -(sapc + 0.027) * 100;
}
