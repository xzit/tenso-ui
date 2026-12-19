import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { jsxElementLines, parseRegistryItem, type RegistryExample } from "@tenso-ui/core";

// Generated pages write each block's `example` (read from its defaults by the registry build) as
// props. These tests hold the promise behind that: a page with the props looks exactly like one
// with bare blocks, and the props it writes type-check against the blocks.
const web = new URL("../", import.meta.url);
const registry = new URL("../../packages/registry/", web);
const built = new URL("dist/r/", registry);
// Inside apps/web, so the page resolves react and the @/ aliases from its node_modules and tsconfig.
const out = new URL("node_modules/.cache/page-examples/", web);

const exportName = (name: string) =>
  name
    .split("-")
    .map((word) => word[0]!.toUpperCase() + word.slice(1))
    .join("");

const blocks = readdirSync(built)
  .filter((file) => file.endsWith(".json") && file !== "index.json" && file !== "ids.json")
  .map((file) => parseRegistryItem(JSON.parse(readFileSync(new URL(file, built), "utf8"))))
  .filter((item) => item.type === "registry:block");

const examples = new Map(blocks.flatMap((item) => (item.example ? [[item.name, item.example] as const] : [])));

describe("block examples", () => {
  test("most blocks have example content", () => {
    assert.ok(blocks.length > 0, "build the registry first");
    assert.ok(examples.size >= blocks.length - 2, `only ${examples.size} of ${blocks.length} blocks have an example`);
  });

  test("every block renders the same with its example props as with none", async () => {
    // Some blocks use the automatic JSX runtime and some import React; under tsx the former need a global.
    (globalThis as { React?: typeof React }).React = React;
    for (const [name, example] of examples) {
      const mod = (await import(fileURLToPath(new URL(`src/components/blocks/${name}.tsx`, registry)))) as Record<
        string,
        React.ComponentType<RegistryExample>
      >;
      const Block = mod[exportName(name)]!;
      assert.equal(
        renderToStaticMarkup(React.createElement(Block, example)),
        renderToStaticMarkup(React.createElement(Block)),
        `${name}: its example props render differently from its defaults`,
      );
    }
  });

  test("a page with every block's example props compiles", () => {
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    const names = [...examples.keys()].sort();
    const page = [
      ...names.map((name) => `import { ${exportName(name)} } from "@/components/blocks/${name}";`),
      "",
      "export default function Page() {",
      "  return (",
      "    <>",
      ...names.flatMap((name) => jsxElementLines(exportName(name), examples.get(name), { indent: "      " })),
      "    </>",
      "  );",
      "}",
      "",
    ].join("\n");
    writeFileSync(new URL("page.tsx", out), page);
    writeFileSync(
      new URL("tsconfig.json", out),
      JSON.stringify({
        extends: fileURLToPath(new URL("tsconfig.json", web)),
        compilerOptions: { incremental: false, noEmit: true },
        // Listed by name: the base config's exclude would drop a node_modules glob.
        files: [fileURLToPath(new URL("page.tsx", out))],
        include: [],
      }),
    );
    try {
      execFileSync(fileURLToPath(new URL("node_modules/.bin/tsc", web)), ["-p", fileURLToPath(out)], {
        encoding: "utf8",
      });
    } catch (error) {
      assert.fail(`The generated page doesn't compile:\n${(error as { stdout?: string }).stdout ?? String(error)}`);
    }
  });
});
