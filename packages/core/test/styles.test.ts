import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildTheme, decodeThemeId, DEFAULT_THEME, encodeThemeId, findThemeStyle, THEME_STYLES } from "../src/index.js";

describe("styles", () => {
  test("every style has a unique name, a description and a valid selection", () => {
    const names = new Set<string>();
    for (const style of THEME_STYLES) {
      assert.ok(!names.has(style.name.toLowerCase()), `${style.name} is unique`);
      names.add(style.name.toLowerCase());
      assert.ok(style.description.length > 0, `${style.name} has a description`);
      const id = encodeThemeId(style.selection);
      assert.deepEqual(decodeThemeId(id), decodeThemeId(encodeThemeId(decodeThemeId(id))));
    }
    assert.equal(THEME_STYLES[0]!.selection, DEFAULT_THEME);
  });

  test("findThemeStyle ignores case", () => {
    assert.equal(findThemeStyle("CARE")?.name, "Care");
    assert.equal(findThemeStyle("nope"), undefined);
  });
});

describe("buildTheme", () => {
  test("starts from the default look without a style", () => {
    assert.equal(buildTheme({}).id, encodeThemeId(DEFAULT_THEME));
    assert.equal(buildTheme({ color: "blue" }).selection.color, "blue");
  });

  test("takes picks in any case and fonts by their name, like styles", () => {
    const built = buildTheme({ body: "Space Grotesk", heading: " Inter ", color: "#6E56CF", radius: "Full" });
    assert.equal(
      built.id,
      buildTheme({ body: "space-grotesk", heading: "inter", color: "#6e56cf", radius: "full" }).id,
    );
  });

  test("overrides a style's picks, and none drops its color or heading font", () => {
    const care = findThemeStyle("Care")!;
    const built = buildTheme({ style: "care", radius: "none", color: "none", heading: "none" });
    assert.equal(built.style, "Care");
    assert.equal(built.selection.radius, "none");
    assert.equal(built.selection.body, care.selection.body);
    assert.equal(built.selection.color, undefined);
    assert.equal(built.selection.heading, undefined);
    // The style's own selection stays as it was.
    assert.ok(care.selection.color);
  });

  test("unknown styles and values name the valid ones", () => {
    assert.throws(() => buildTheme({ style: "nope" }), /Unknown style "nope"\. Use one of: Default/);
    assert.throws(() => buildTheme({ shadow: "huge" }), /Unknown shadow "huge"\. Use one of: none/);
  });
});
