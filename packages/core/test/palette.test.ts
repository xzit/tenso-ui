import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { BASE_COLORS, BLACK_ALPHA, SCALES, THEME_COLORS, WHITE_ALPHA } from "../src/index.js";
import { paletteP3Source, paletteSource, toOklch } from "../scripts/palette-source.js";

describe("palette", () => {
  test("src/palette.ts matches what scripts/palette-source.ts generates (run pnpm palette)", () => {
    const file = readFileSync(new URL("../src/palette.ts", import.meta.url), "utf-8");
    assert.equal(file, paletteSource());
  });

  test("src/palette-p3.ts matches what scripts/palette-source.ts generates (run pnpm palette)", () => {
    const file = readFileSync(new URL("../src/palette-p3.ts", import.meta.url), "utf-8");
    assert.equal(file, paletteP3Source());
  });

  test("every scale has twelve solid and twelve alpha steps per mode", () => {
    for (const [name, scale] of Object.entries(SCALES)) {
      for (const mode of ["light", "lightAlpha", "dark", "darkAlpha"] as const) {
        assert.equal(scale[mode].length, 12, `${name}.${mode}`);
        for (const value of scale[mode]) assert.match(value, /^oklch\([\d.]+ [\d.]+ [\d.]+( \/ [\d.]+)?\)$/);
      }
    }
    assert.equal(WHITE_ALPHA.length, 12);
    assert.equal(BLACK_ALPHA.length, 12);
  });

  test("every gray and color the catalog names has a scale", () => {
    const names = [
      ...BASE_COLORS.flatMap((base) => (base.scale ? [base.scale] : [])),
      ...THEME_COLORS.flatMap((color) => [color.id, color.gray]),
    ];
    for (const name of names) assert.ok(SCALES[name], name);
  });

  test("converts sRGB to OKLCH", () => {
    assert.equal(toOklch("#ffffff"), "oklch(1 0 0)");
    assert.equal(toOklch("#000000"), "oklch(0 0 0)");
    // Chroma that rounds to 0 has no hue.
    assert.equal(toOklch("#fcfcfc"), "oklch(0.9911 0 0)");
    assert.equal(toOklch("#00000003"), "oklch(0 0 0 / 0.012)");
    assert.equal(toOklch("rgba(255, 255, 255, 0.5)"), "oklch(1 0 0 / 0.5)");
    // Radix blue 9.
    assert.equal(toOklch("#0090ff"), SCALES.blue!.light[8]);
  });
});
