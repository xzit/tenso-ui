/**
 * Reads the example content of a block from its own source: the default
 * value of every prop that plain data can hold (text, numbers, links, lists
 * of those). Generated pages write these values out as props, so the user
 * edits the content in the page file. Defaults that hold elements (media,
 * icons, logos) stay in the block, and so do props a page doesn't need.
 *
 * The block is bundled with esbuild and run in Node: the defaults are read
 * from the running code rather than parsed, so `items = defaultItems` or a
 * computed list gives the same value the block renders with.
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "acorn";
import { build } from "esbuild";
type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/** Props a page never sets: wiring, not content. */
const SKIP = new Set(["className", "children", "id"]);

type Found = { example: Record<string, JsonValue>; skipped: string[] };

interface AcornNode {
  type: string;
  start: number;
  end: number;
  [key: string]: unknown;
}

/** A value JSON can hold, as it is; undefined when anything inside is an element, a function or such. */
function toJson(value: unknown): JsonValue | undefined {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (Array.isArray(value)) {
    const out: JsonValue[] = [];
    for (const entry of value) {
      const json = toJson(entry);
      if (json === undefined) return undefined;
      out.push(json);
    }
    return out;
  }
  if (typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype && !("$$typeof" in value)) {
    const out: Record<string, JsonValue> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry === undefined) continue;
      const json = toJson(entry);
      if (json === undefined) return undefined;
      out[key] = json;
    }
    return out;
  }
  return undefined;
}

/** Each defaulted prop of `exportName`'s first parameter, as source text of its default. */
function defaultExpressions(code: string, exportName: string) {
  const program = parse(code, { ecmaVersion: "latest", sourceType: "module" }) as unknown as { body: AcornNode[] };
  for (const node of program.body) {
    const fn = (node.type === "ExportNamedDeclaration" ? node.declaration : node) as AcornNode | null;
    if (fn?.type !== "FunctionDeclaration" || (fn.id as { name: string } | null)?.name !== exportName) continue;
    const param = (fn.params as AcornNode[])[0];
    if (!param || param.type !== "ObjectPattern") return [];
    return (param.properties as AcornNode[]).flatMap((prop) => {
      const value = prop.value as AcornNode;
      const key = prop.key as { name?: string; value?: string };
      if (prop.type !== "Property" || value.type !== "AssignmentPattern") return [];
      const right = value.right as AcornNode;
      return [{ name: key.name ?? String(key.value), source: code.slice(right.start, right.end) }];
    });
  }
  throw new Error(`no function ${exportName} found`);
}

/**
 * Example props of the block exported as `exportName` from `file`, read from
 * its defaults. `skipped` lists the defaulted props left out because they
 * hold more than data.
 */
export async function readExample(file: string, exportName: string, root: string): Promise<Found> {
  const result = await build({
    entryPoints: [file],
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    jsx: "automatic",
    keepNames: false,
    minify: false,
    external: ["react", "react/*", "react-dom", "cn"],
    tsconfig: join(root, "tsconfig.json"),
    logLevel: "silent",
  });
  const code = result.outputFiles[0]!.text;
  const defaults = defaultExpressions(code, exportName);
  // Each default as a getter, so one that throws (or reads another prop) only loses itself.
  const probe = `\nexport const __tensoDefaults = {\n${defaults
    .map(({ name, source }) => `  ${JSON.stringify(name)}: () => (${source}),`)
    .join("\n")}\n};\n`;

  // Inside the package, so "react" resolves from its node_modules.
  const dir = mkdtempSync(join(root, "node_modules", ".examples-"));
  try {
    const out = join(dir, "block.mjs");
    writeFileSync(out, code + probe, "utf-8");
    const mod = (await import(pathToFileURL(out).href)) as { __tensoDefaults: Record<string, () => unknown> };
    const example: Record<string, JsonValue> = {};
    const skipped: string[] = [];
    for (const { name } of defaults) {
      if (SKIP.has(name)) continue;
      let json: JsonValue | undefined;
      try {
        json = toJson(mod.__tensoDefaults[name]!());
      } catch {
        json = undefined;
      }
      // null and false defaults mean "nothing here": writing them out adds no content.
      if (json === null || json === false) continue;
      if (json === undefined) skipped.push(name);
      else example[name] = json;
    }
    return { example, skipped };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
