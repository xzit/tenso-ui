import type { JsonValue, RegistryExample } from "./registry.js";

/** Line width the generated code aims for: Prettier's default, since most projects keep it. */
const WIDTH = 80;

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/** A JavaScript literal for a JSON value, on one line when it fits from `column`, else one entry per line. */
function literal(value: JsonValue, indent: string, column: number, tail: number): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  const inner = `${indent}  `;
  const entries = Array.isArray(value)
    ? value.map((entry) => ({ key: "", entry }))
    : Object.entries(value).map(([key, entry]) => ({
        key: `${IDENTIFIER.test(key) ? key : JSON.stringify(key)}: `,
        entry,
      }));
  const [open, close] = Array.isArray(value) ? ["[", "]"] : ["{", "}"];
  if (entries.length === 0) return `${open}${close}`;

  const flatEntries = entries.map(({ key, entry }) => key + literal(entry, indent, Infinity, 0));
  const flat = Array.isArray(value) ? `[${flatEntries.join(", ")}]` : `{ ${flatEntries.join(", ")} }`;
  if (!flat.includes("\n") && column + flat.length + tail <= WIDTH) return flat;

  const lines = entries.map(
    ({ key, entry }) => `${inner}${key}${literal(entry, inner, inner.length + key.length, 1)},`,
  );
  return `${open}\n${lines.join("\n")}\n${indent}${close}`;
}

/** Whether a string can be a quoted JSX attribute as it is (JSX reads `&…;` entities and no escapes there). */
function plainAttribute(value: string) {
  return !/["\\\n\r&]/.test(value);
}

/**
 * Lines of a JSX element for a block with its example props written out as
 * attributes, for React and for Astro pages that render React components:
 *
 *   <Hero1
 *     title="Medium length hero headline goes here"
 *     primaryCta={{ label: "Get started", href: "#" }}
 *   />
 *
 * `directives` go first, as they are (Astro's `client:load`). Without props
 * the element stays on one line.
 */
export function jsxElementLines(
  name: string,
  props: RegistryExample | undefined,
  opts: { indent: string; directives?: string[] },
): string[] {
  const { indent, directives = [] } = opts;
  const entries = Object.entries(props ?? {});
  if (entries.length === 0) return [`${indent}<${[name, ...directives].join(" ")} />`];

  const inner = `${indent}  `;
  const attributes = entries.map(([key, value]) => {
    if (typeof value === "string" && plainAttribute(value)) return `${inner}${key}="${value}"`;
    const start = inner.length + key.length + 2;
    return `${inner}${key}={${literal(value, inner, start, 1)}}`;
  });
  return [`${indent}<${name}`, ...directives.map((directive) => `${inner}${directive}`), ...attributes, `${indent}/>`];
}
