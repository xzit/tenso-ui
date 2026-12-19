import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  describeTheme,
  BASE_COLORS,
  COLOR_ROLES,
  colorTokens,
  customThemeColor,
  DEFAULT_THEME,
  decodeThemeId,
  encodeThemeId,
  findThemeColor,
  generateRadixColors,
  themeFromId,
  type ThemeSelection,
  type TokenValues,
} from "../src/index.js";
import { apcaLc } from "./apca.js";

function resolve(tokens: TokenValues, value: string): string {
  const match = /^var\(--([\w-]+)\)$/.exec(value);
  if (!match) return value;
  const next = tokens[match[1]!];
  assert.ok(next !== undefined, `--${match[1]} is used but not defined`);
  return resolve(tokens, next);
}

const role = (tokens: TokenValues, name: string) => resolve(tokens, `var(--${COLOR_ROLES[name]!.at(-1)})`);

const HEXES = [
  "#6e56cf",
  "#ff5a1f",
  "#16a34a",
  "#facc15",
  "#0ea5e9",
  "#ec4899",
  "#8b5a2b",
  "#00ffcc",
  "#111827",
  "#ffffff",
];

/**
 * Floors for custom theme colors. Step 9 is the picked color itself and Radix
 * keeps white text on it down to APCA Lc 40: mid-tone colors (Tailwind's
 * 500s) can't do better with any text.
 */
const MIN_LC: [text: string, background: string, min: number][] = [
  ["foreground", "background", 90],
  ["muted-foreground", "background", 60],
  ["primary-foreground", "primary", 40],
  ["primary-muted-foreground", "primary-muted", 50],
];

describe("custom theme colors", () => {
  test("the port gives what radix-ui.com/colors/custom gives for its default palette", () => {
    // Radix's defaults: accent #3D63DD, gray #8B8D98, white page. Output of the original
    // generate-radix-colors.tsx (radix-ui/website 402e749) with colorjs.io 0.5.2.
    const result = generateRadixColors({
      appearance: "light",
      accent: "#3D63DD",
      gray: "#8B8D98",
      background: "#FFFFFF",
    });
    assert.deepEqual(result.accentScale, [
      "#fdfdfe",
      "#f7f9ff",
      "#edf2fe",
      "#dfeaff",
      "#d0dfff",
      "#bdd1ff",
      "#a6bff9",
      "#87a5ef",
      "#3d63dd",
      "#3657c3",
      "#395bc7",
      "#1d2e5c",
    ]);
  });

  test("step 9 is the color itself, in both modes", () => {
    for (const hex of ["#6e56cf", "#ff5a1f", "#16a34a"]) {
      const tokens = colorTokens(BASE_COLORS[0]!, customThemeColor(hex));
      assert.equal(tokens.light["primary-9"], hex);
      assert.equal(tokens.dark["primary-9"], hex);
    }
  });

  test("only primary changes: the gray and the page stay Radix's published ones", () => {
    const custom = colorTokens(BASE_COLORS[0]!, customThemeColor("#6e56cf"));
    // Violet pairs with mauve too, so everything but primary must match.
    const catalog = colorTokens(BASE_COLORS[0]!, findThemeColor("violet"));
    assert.equal(customThemeColor("#6e56cf").gray, "mauve");
    for (const mode of ["light", "dark"] as const) {
      for (const key of Object.keys(custom[mode]).filter((name) => !name.startsWith("primary")))
        assert.equal(custom[mode][key], catalog[mode][key], `${mode} ${key}`);
    }
  });

  test("text keeps Radix's contrast on every base color and mode", () => {
    const failures: string[] = [];
    for (const base of BASE_COLORS)
      for (const hex of HEXES) {
        const tokens = colorTokens(base, customThemeColor(hex));
        for (const [mode, values] of Object.entries(tokens))
          for (const [text, surface, min] of MIN_LC) {
            const lc = apcaLc(role(values, text), role(values, surface));
            if (lc < min) failures.push(`${base.id} ${hex} ${mode}: ${text} on ${surface} Lc ${lc.toFixed(1)}`);
          }
      }
    assert.deepEqual(failures, []);
  });

  test("Auto pairs a custom color with a gray by hue, and pure grays with Gray", () => {
    const pairs = {
      "#6e56cf": "mauve",
      "#0ea5e9": "slate",
      "#16a34a": "olive",
      "#f59e0b": "sand",
      "#9ca3af": "slate",
      "#000000": "gray",
      "#808080": "gray",
      "#ffffff": "gray",
    };
    for (const [hex, gray] of Object.entries(pairs)) assert.equal(customThemeColor(hex).gray, gray, hex);
  });
});

describe("theme ids with a custom color", () => {
  test("hex colors round-trip with any other pick", () => {
    const selections: ThemeSelection[] = [
      { ...DEFAULT_THEME, color: "#6e56cf" },
      { ...DEFAULT_THEME, base: "sand", color: "#ff5a1f", radius: "full", shadow: "small" },
      { ...DEFAULT_THEME, color: "#000000" },
      { ...DEFAULT_THEME, color: "#ffffff" },
    ];
    for (const selection of selections) {
      assert.deepEqual(decodeThemeId(encodeThemeId(selection)), selection);
      assert.doesNotThrow(() => themeFromId(encodeThemeId(selection)));
    }
  });

  test("hex colors are stored lowercase, in full", () => {
    assert.equal(decodeThemeId(encodeThemeId({ ...DEFAULT_THEME, color: "#ABC" })).color, "#aabbcc");
  });

  test("a custom color adds only a few characters", () => {
    const plain = encodeThemeId({ ...DEFAULT_THEME, color: "iris" });
    const custom = encodeThemeId({ ...DEFAULT_THEME, color: "#6e56cf" });
    assert.ok(custom.length - plain.length <= 4, `${plain} → ${custom}`);
  });

  test("descriptions show the hex color and the gray Auto pairs it with", () => {
    const rows = describeTheme(encodeThemeId({ ...DEFAULT_THEME, color: "#6e56cf" }));
    assert.equal(rows.find((row) => row.key === "color")!.value, "#6E56CF (custom)");
    assert.equal(rows.find((row) => row.key === "base")!.value, "Auto (Mauve)");
  });

  test("bad hex colors and custom grays fail with a clear message", () => {
    assert.throws(
      () => encodeThemeId({ ...DEFAULT_THEME, color: "#12345" }),
      /Unknown theme color "#12345"\. Use a hex color or one of:/,
    );
    assert.throws(
      () => encodeThemeId({ ...DEFAULT_THEME, base: "#8b8d98" }),
      /Unknown base color "#8b8d98"\. Use one of:/,
    );
  });
});
