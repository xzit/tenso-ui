import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import {
  baseTokens,
  COLOR_ROLES,
  colorRoleValue,
  DARK_SELECTOR,
  DEFAULT_THEME,
  LIGHT_SELECTOR,
  SHADOWS,
  themeFromSelection,
  TOKEN_LAYER_ANCHOR,
  tokenLayerCss,
} from "../src/index.js";

describe("token layer", () => {
  test("styles/tokens.css is up to date (run pnpm tokens)", () => {
    const file = readFileSync(new URL("../../../styles/tokens.css", import.meta.url), "utf-8");
    assert.equal(file, tokenLayerCss());
  });

  test("starts at the anchor and has the light and dark blocks the CLI looks for, in the base layer", () => {
    const css = tokenLayerCss();
    assert.ok(css.startsWith(`/* ${TOKEN_LAYER_ANCHOR} */`));
    const layer = css.slice(css.indexOf("@layer base {"));
    // Inside @layer base, so utilities on an element (role overrides, bg-surface) win over the tokens.
    assert.ok(
      layer.includes(
        `\n  ${LIGHT_SELECTOR} {\n    color-scheme: light;\n    color: var(--foreground, var(--gray-12));\n`,
      ),
    );
    assert.ok(
      layer.includes(
        `\n  ${DARK_SELECTOR} {\n    color-scheme: dark;\n    color: var(--foreground, var(--gray-12));\n`,
      ),
    );
    assert.equal(css.split(`${DARK_SELECTOR} {`).length, 2, "one dark block");
  });

  test("every color role spells out its chain, so it resolves where it is used", () => {
    const css = tokenLayerCss();
    for (const key of Object.keys(COLOR_ROLES)) {
      assert.ok(css.includes(`--color-${key}: ${colorRoleValue(key)};`), key);
    }
    // Tailwind inlines one level only, so a role never reads another --color-* variable.
    assert.doesNotMatch(css, /--color-[\w-]+: [^;]*var\(--color-/);
    assert.doesNotMatch(css, /tone/);
  });

  test("a light token that reads a mode color is in the dark block too, so it resolves again in dark sections", () => {
    // The default tokens, and a theme with every shadow (the default shadow reads no color).
    const sets = [baseTokens, ...SHADOWS.map((shadow) => themeFromSelection({ ...DEFAULT_THEME, shadow: shadow.id }))];
    for (const { light, dark = {} } of sets) {
      const darkKeys = new Set(Object.keys(dark));
      for (const [key, value] of Object.entries(light)) {
        const readsModeColor = [...value.matchAll(/var\(--([\w-]+)\)/g)].some(([, name]) => darkKeys.has(name!));
        if (readsModeColor) assert.ok(darkKeys.has(key), `--${key}`);
      }
    }
  });

  test("every var() the light and dark blocks use is defined", () => {
    const defined = new Set([...Object.keys(baseTokens.light), ...Object.keys(baseTokens.dark)]);
    for (const mode of [baseTokens.light, baseTokens.dark]) {
      for (const value of Object.values(mode)) {
        for (const [, name] of value.matchAll(/var\(--([\w-]+)\)/g)) assert.ok(defined.has(name!), `--${name}`);
      }
    }
  });
});
