import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  BASE_COLORS,
  COLOR_ROLES,
  COLOR_SCALES,
  colorRoleValue,
  colorTokens,
  FIXED_COLOR_TOKENS,
  themeColorTokens,
  SCALE_ROLES,
  THEME_COLORS,
  tokenLayerCss,
  type TokenValues,
} from "../src/index.js";
import { apcaLc } from "./apca.js";

/** Follows var(--x) references inside one mode's tokens down to a value. */
function resolve(tokens: TokenValues, value: string, seen: string[] = []): string {
  const match = /^var\(--([\w-]+)\)$/.exec(value);
  if (!match) return value;
  const name = match[1]!;
  assert.ok(!seen.includes(name), `cycle: ${[...seen, name].join(" → ")}`);
  const next = tokens[name];
  assert.ok(next !== undefined, `--${name} is used but not defined`);
  return resolve(tokens, next, [...seen, name]);
}

/** The color a role shows when no element sets it: its source, in one mode's tokens. */
function role(tokens: TokenValues, name: string): string {
  return resolve(tokens, `var(--${COLOR_ROLES[name]!.at(-1)})`);
}

const isSource = (name: string) => /^(gray|primary|destructive)-(a?\d+|contrast)$/.test(name) || name === "page";

const combos = BASE_COLORS.flatMap((base) =>
  [undefined, ...THEME_COLORS].map((color) => ({ base, color, label: `${base.id} + ${color?.id ?? "no color"}` })),
);

/**
 * Text on background pairs with the APCA Lc each must reach in every theme
 * and mode. The floors follow Radix's targets (step 12 for body text, step 11
 * for supporting text and labels on solid step 9); text on a muted brand fill
 * (step 11 on step 3) is a little under Lc 60 in a few blues, as in Radix
 * itself, and so is a button inverted on a primary band (primary on
 * primary-foreground, Lc 55 on orange), so their floors guard against
 * regressions only.
 */
const MIN_LC: [text: string, background: string, min: number][] = [
  ["foreground", "background", 90],
  ["foreground", "surface", 90],
  ["foreground", "muted", 90],
  ["muted-foreground", "background", 60],
  ["muted-foreground", "surface", 60],
  ["muted-foreground", "muted", 58],
  ["primary-foreground", "primary", 60],
  ["primary-muted-foreground", "primary-muted", 57],
  ["destructive-foreground", "destructive", 60],
  ["destructive-muted-foreground", "destructive-muted", 57],
  ["gray-foreground", "gray", 60],
  // A primary button inverted on a band in the primary color (cta-3).
  ["primary", "primary-foreground", 55],
];

describe("colorTokens", () => {
  test("every var() a token uses is defined in the same mode", () => {
    for (const { base, color } of combos) {
      const tokens = colorTokens(base, color);
      for (const mode of [tokens.light, tokens.dark]) {
        for (const value of Object.values(mode)) {
          for (const [, name] of value.matchAll(/var\(--([\w-]+)\)/g)) resolve(mode, `var(--${name})`);
        }
      }
    }
  });

  test("text keeps Radix's contrast in every theme and mode", () => {
    const failures: string[] = [];
    for (const { base, color, label } of combos) {
      const tokens = colorTokens(base, color);
      for (const [mode, values] of Object.entries(tokens)) {
        for (const [text, background, min] of MIN_LC) {
          // The tolerance covers the 4-decimal rounding of palette.ts.
          const lc = apcaLc(role(values, text), role(values, background));
          if (lc < min - 0.5)
            failures.push(`${label}, ${mode}: ${text} on ${background} is Lc ${lc.toFixed(1)} < ${min}`);
        }
      }
    }
    assert.deepEqual(failures, []);
  });

  test("without a theme color, the solid steps are the gray's step 12, with step 1 text", () => {
    const tokens = colorTokens(BASE_COLORS[0]!);
    assert.deepEqual(COLOR_ROLES.primary, ["primary", "primary-9"]);
    for (const mode of [tokens.light, tokens.dark]) {
      assert.equal(mode["primary-9"], "var(--gray-12)");
      assert.equal(mode["primary-contrast"], "var(--gray-1)");
      assert.equal(mode["primary-8"], "var(--gray-8)");
      assert.equal(mode["primary-a7"], "var(--gray-a7)");
    }
  });

  test("a theme writes only what its picks change", () => {
    const fixed = Object.keys(FIXED_COLOR_TOKENS.light);
    for (const { base, color, label } of combos) {
      const picked = themeColorTokens(base, color);
      assert.deepEqual(Object.keys(picked.light), Object.keys(picked.dark), label);
      for (const key of fixed) assert.ok(!(key in picked.light), `${label}: ${key}`);
      // Each scale's contrast color follows its steps.
      const keys = Object.keys(picked.light);
      assert.equal(keys.indexOf("gray-contrast"), keys.indexOf("gray-a12") + 1, label);
      assert.equal(keys.indexOf("primary-contrast"), keys.indexOf("primary-a12") + 1, label);
    }
  });

  test("tokens read sources only, so an element can set a source and everything inside follows", () => {
    for (const { base, color, label } of combos) {
      for (const [mode, values] of Object.entries(colorTokens(base, color))) {
        for (const [key, value] of Object.entries(values)) {
          for (const [, name] of value.matchAll(/var\(--([\w-]+)\)/g)) {
            assert.ok(isSource(name!), `${label}, ${mode}: --${key} reads --${name}, which isn't a source`);
          }
        }
      }
    }
  });

  test("every role ends at a source, through optional variables that only roles name", () => {
    const tokens = colorTokens(BASE_COLORS[0]!).light;
    for (const [name, chain] of Object.entries(COLOR_ROLES)) {
      assert.equal(chain[0], name);
      assert.ok(isSource(chain.at(-1)!), name);
      assert.ok(chain.at(-1)! in tokens, name);
      for (const hook of chain.slice(0, -1)) {
        assert.ok(hook in COLOR_ROLES, `${name} reads --${hook}, which isn't a role`);
        assert.ok(!(hook in tokens), `--${hook} is written in the token blocks, so it can't be optional`);
      }
    }
    // Every scale has the same roles; the default ones mix them, gray with a primary ring.
    for (const scale of COLOR_SCALES)
      for (const [suffix] of SCALE_ROLES) assert.ok((suffix ? `${scale}-${suffix}` : scale) in COLOR_ROLES);
    assert.equal(colorRoleValue("border"), "var(--border, var(--gray-border, var(--gray-6)))");
    assert.equal(colorRoleValue("ring"), "var(--ring, var(--primary-ring, var(--primary-8)))");
    assert.equal(colorRoleValue("background"), "var(--background, var(--gray-background, var(--page)))");
    assert.equal(colorRoleValue("foreground"), "var(--foreground, var(--gray-12))");
  });

  test("steps aren't Tailwind colors, so classes always name a role", () => {
    assert.doesNotMatch(tokenLayerCss(), /--color-(gray|primary|destructive)-a?\d+:/);
    assert.ok(!("secondary" in COLOR_ROLES));
  });

  test("Auto takes the gray Radix pairs with the theme color", () => {
    const auto = BASE_COLORS[0]!;
    for (const color of THEME_COLORS) {
      const gray = BASE_COLORS.find((base) => base.scale === color.gray)!;
      assert.deepEqual(colorTokens(auto, color).light["gray-1"], colorTokens(gray, color).light["gray-1"], color.id);
    }
  });

  test("colors with darkText get dark text on step 9", () => {
    for (const color of THEME_COLORS) {
      const foreground = colorTokens(BASE_COLORS[0]!, color).light["primary-contrast"];
      if (color.darkText) assert.notEqual(foreground, "oklch(1 0 0)", color.id);
      else assert.equal(foreground, "oklch(1 0 0)", color.id);
    }
  });
});
