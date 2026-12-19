import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";

// The contract promises data-slot parts, and the docs list them by hand: these tests keep the
// lists in step with the source, so a part added to a component can't ship undocumented.
const root = new URL("../../../", import.meta.url);
const components = new URL("packages/registry/src/components/", root);
const docs = new URL("apps/web/content/docs/", root);

const slotsIn = (file: URL) =>
  new Set([...readFileSync(file, "utf8").matchAll(/data-slot="([a-z-]+)"/g)].map((match) => match[1]!));

/** The data-slot names in a page's "## Parts" section, or null when it has none. */
function documentedParts(page: string): Set<string> | null {
  const section = /^## Parts\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(page)?.[1];
  if (section === undefined) return null;
  return new Set(
    [...section.matchAll(/`([a-z][a-z-]*)`/g)].map((match) => match[1]!).filter((name) => !name.startsWith("data-")),
  );
}

const names = (dir: URL) =>
  readdirSync(dir)
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => file.slice(0, -4));

describe("data-slot parts", () => {
  test("every primitive names its parts after itself and lists them all on its page", () => {
    for (const name of names(new URL("ui/", components))) {
      const slots = slotsIn(new URL(`ui/${name}.tsx`, components));
      for (const slot of slots) assert.ok(slot === name || slot.startsWith(`${name}-`), `${name}: ${slot}`);
      const page = readFileSync(new URL(`primitives/${name}.mdx`, docs), "utf8");
      assert.deepEqual(documentedParts(page), slots, `primitives/${name}.mdx`);
    }
  });

  test("every block's root takes its category, and its own parts are listed on its page", () => {
    const blockPages = new Map<string, string>();
    for (const group of readdirSync(new URL("blocks/", docs), { withFileTypes: true })) {
      if (!group.isDirectory()) continue;
      for (const file of readdirSync(new URL(`blocks/${group.name}/`, docs))) {
        if (file.endsWith(".mdx")) blockPages.set(file.slice(0, -4), `blocks/${group.name}/${file}`);
      }
    }
    for (const name of names(new URL("blocks/", components))) {
      const category = /^([a-z-]+)-\d+$/.exec(name)?.[1];
      assert.ok(category, name);
      const slots = slotsIn(new URL(`blocks/${name}.tsx`, components));
      assert.ok(slots.has(category), `${name} has no data-slot="${category}"`);
      slots.delete(category);
      const path = blockPages.get(name);
      assert.ok(path, `${name} has no docs page`);
      const parts = documentedParts(readFileSync(new URL(path, docs), "utf8"));
      if (slots.size === 0) continue;
      assert.ok(parts, `${path} needs a Parts section for ${[...slots].join(", ")}`);
      for (const slot of slots) assert.ok(parts.has(slot), `${path} doesn't list ${slot}`);
      assert.ok(parts.has(category), `${path} doesn't list its root, ${category}`);
    }
  });
});
