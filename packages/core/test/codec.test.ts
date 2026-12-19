import assert from "node:assert/strict";
import { describe, test } from "node:test";
import Sqids from "sqids";
import {
  describeTheme,
  BASE_COLORS,
  DEFAULT_THEME,
  decodePreset,
  decodeThemeId,
  encodePreset,
  encodeThemeId,
  FIELD_STYLES,
  FONTS,
  HEADING_SCALES,
  HEADING_TRACKINGS,
  HEADING_WEIGHTS,
  PRESET_ALPHABET,
  PRESET_MIN_LENGTH,
  RADII,
  SHADOWS,
  THEME_COLORS,
  THEME_FORMAT_VERSION,
  themeFromId,
  type ThemeSelection,
} from "../src/index.js";

const sqids = new Sqids({ alphabet: PRESET_ALPHABET, minLength: PRESET_MIN_LENGTH });

// Known theme id vectors and the frozen catalog order live in packages/cli/test/cli.test.ts.
describe("theme ids", () => {
  test("every base color and theme color round-trips", () => {
    for (const base of BASE_COLORS) {
      for (const color of [undefined, ...THEME_COLORS]) {
        const selection: ThemeSelection = { base: base.id, body: "inter", radius: "medium" };
        if (color) selection.color = color.id;
        assert.deepEqual(decodeThemeId(encodeThemeId(selection)), selection);
      }
    }
  });

  test("every option of every optional pick round-trips and is left out at its default", () => {
    const picks = {
      radius: RADII,
      fields: FIELD_STYLES,
      headingWeight: HEADING_WEIGHTS,
      shadow: SHADOWS,
      headingTracking: HEADING_TRACKINGS,
      headingScale: HEADING_SCALES,
    } as const;
    for (const [key, options] of Object.entries(picks)) {
      for (const [index, option] of options.entries()) {
        const selection = { ...DEFAULT_THEME, [key]: option.id };
        const decoded = decodeThemeId(encodeThemeId(selection));
        if (index === 0 && key !== "radius") assert.deepEqual(decoded, DEFAULT_THEME, `${key} ${option.id}`);
        else assert.deepEqual(decoded, selection, `${key} ${option.id}`);
      }
    }
  });

  test("every font works as body and as heading", () => {
    for (const font of FONTS) {
      const selection = { ...DEFAULT_THEME, body: font.id, heading: font.id };
      assert.deepEqual(decodeThemeId(encodeThemeId(selection)), selection);
      assert.deepEqual(themeFromId(encodeThemeId(selection)).fonts, [font.package]);
    }
  });

  test("a single-weight heading font sets headings to 400", () => {
    const font = FONTS.find((option) => option.singleWeight)!;
    const theme = themeFromId(encodeThemeId({ ...DEFAULT_THEME, heading: font.id, headingWeight: "bold" }));
    assert.equal(theme.light["heading-weight"], "400");
  });

  test("rejects ids that spell out trailing defaults, newer formats and unknown indexes", () => {
    const canonical = encodeThemeId({ ...DEFAULT_THEME, shadow: "small" });
    const padded = sqids.encode([...sqids.decode(canonical), 0]);
    assert.throws(() => decodeThemeId(padded), /Invalid theme id/);
    assert.throws(() => decodeThemeId(sqids.encode([THEME_FORMAT_VERSION + 1, 0, 0, 1, 0])), /newer than/);
    assert.throws(() => decodeThemeId(sqids.encode([1, BASE_COLORS.length, 0, 1, 0])), /no base color/);
    assert.throws(() => decodeThemeId(sqids.encode([1, 0, THEME_COLORS.length + 1, 1, 0])), /no theme color/);
    assert.throws(() => decodeThemeId("not-an-id"), /Invalid theme id/);
  });

  test("describes every pick in id order, with /themes labels and which are defaults", () => {
    const rows = describeTheme(encodeThemeId(DEFAULT_THEME));
    assert.deepEqual(
      rows.map((row) => row.label),
      [
        "Base color",
        "Theme color",
        "Body font",
        "Heading font",
        "Radius",
        "Fields",
        "Heading weight",
        "Shadow",
        "Heading tracking",
        "Heading size",
      ],
    );
    assert.ok(rows.every((row) => row.isDefault));
    assert.equal(rows[0]!.value, "Auto (Gray)");
    assert.equal(rows[3]!.value, "Same as body");

    const value = (selection: Parameters<typeof encodeThemeId>[0]) =>
      Object.fromEntries(describeTheme(encodeThemeId(selection)).map((row) => [row.key, [row.value, row.isDefault]]));
    const styled = value({
      ...DEFAULT_THEME,
      color: "blue",
      heading: "jetbrains-mono",
      radius: "small",
      shadow: "large",
    });
    assert.deepEqual(styled.base, ["Auto (Slate)", true]);
    assert.deepEqual(styled.color, ["Blue", false]);
    assert.deepEqual(styled.heading, ["JetBrains Mono", false]);
    assert.deepEqual(styled.radius, ["Small", false]);
    assert.deepEqual(styled.shadow, ["Large", false]);
    assert.deepEqual(value({ ...DEFAULT_THEME, base: "sand" }).base, ["Sand", false]);
    assert.deepEqual(value({ ...DEFAULT_THEME, heading: "instrument-serif", headingWeight: "bold" }).headingWeight, [
      "Regular (the font has one weight)",
      false,
    ]);
  });
});

// Known preset vectors live in packages/cli/test/page.test.ts.
describe("preset codes", () => {
  test("round-trip block ids in order, repeats included", () => {
    const ids = [13, 15, 15, 40, 29];
    assert.deepEqual(decodePreset(encodePreset(ids)).ids, ids);
  });

  test("reject codes that aren't canonical", () => {
    const code = encodePreset([15]);
    assert.throws(() => decodePreset(code.slice(0, -1)));
    assert.throws(() => decodePreset(`${code}!`));
  });
});
