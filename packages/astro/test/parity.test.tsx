import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { type DefaultTreeAdapterTypes, parse } from "parse5";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Primitives } from "./primitives";

// Every block has to give the same HTML in Astro as in React, with its sample content.
(globalThis as { React?: typeof React }).React = React;
const dist = new URL("../dist/", import.meta.url);
const reactBlocks = new URL("../../registry/src/components/blocks/", import.meta.url);

/** Attributes that join parts by an id or a name, which React makes up and Astro writes by hand. */
const LINKS = new Set(["id", "for", "name", "form", "aria-controls", "aria-describedby", "aria-labelledby"]);
/** Attributes only Astro and its scripts read. */
const SCRIPT = new Set(["data-price", "data-compare-at-price", "data-disabled", "data-variant-id", "slot"]);
const BOOLEANS = new Set(["checked", "disabled", "open", "required", "selected"]);

function lines(html: string) {
  const out: string[] = [];
  const visit = (node: DefaultTreeAdapterTypes.Node, depth: number) => {
    const indent = "  ".repeat(depth);
    if ("value" in node) {
      const text = node.value.trim();
      if (text) out.push(`${indent}"${text.replace(/\s+/g, " ")}"`);
      return;
    }
    if (!("tagName" in node) || ["script", "link", "style"].includes(node.tagName)) return;
    const attributes = new Map(node.attrs.map(({ name, value }) => [name, value]));
    // Wrappers the scripts look for, and parts that wait for another choice.
    if (attributes.has("hidden") && attributes.get("role") !== "tabpanel") return;
    if (attributes.get("class") === "contents") {
      for (const child of node.childNodes) visit(child, depth);
      return;
    }
    const shown = [...attributes]
      .filter(([name, value]) => !SCRIPT.has(name) && value !== "product-form-variant" && !(name === "class" && !value))
      .map(([name, value]) => {
        if (LINKS.has(name) && /_R_|^(?:[a-z-]+-\d|cart-discount|email)(?:-|$)/.test(value)) return `${name}=*`;
        if (name === "class") return `class=${value.split(/\s+/).sort().join(" ")}`;
        return `${name}=${BOOLEANS.has(name) ? "" : value}`;
      });
    out.push(`${indent}<${node.tagName} ${shown.sort().join(" ")}>`);
    for (const child of node.childNodes) visit(child, depth + 1);
  };
  // The parser, as the browser, keeps the first of two equal attributes.
  const root = parse(`<!doctype html><body>${html}`).childNodes.find((node) => node.nodeName === "html")!;
  const body = (root as DefaultTreeAdapterTypes.Element).childNodes.find((node) => node.nodeName === "body")!;
  for (const child of (body as DefaultTreeAdapterTypes.Element).childNodes) visit(child, 0);
  return out;
}

const bodyOf = (file: string) => /<body[^>]*>([\s\S]*)<\/body>/.exec(readFileSync(new URL(file, dist), "utf8"))![1]!;

describe("Astro and React give the same HTML", () => {
  test("primitives", () => {
    assert.deepEqual(lines(bodyOf("primitives/index.html")), lines(renderToStaticMarkup(<Primitives />)));
  });

  for (const file of readdirSync(reactBlocks)) {
    const name = file.slice(0, -".tsx".length);
    test(name, async () => {
      const mod = (await import(new URL(file, reactBlocks).href)) as Record<string, React.ComponentType>;
      const Block = Object.values(mod).find((value) => typeof value === "function")!;
      assert.deepEqual(lines(bodyOf(`blocks/${name}/index.html`)), lines(renderToStaticMarkup(<Block />)));
    });
  }
});
