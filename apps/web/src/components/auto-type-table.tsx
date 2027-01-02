import path from "node:path";
import { highlight } from "fumadocs-core/highlight";
import { createFileSystemGeneratorCache, createGenerator, type RawTag } from "fumadocs-typescript";
import type { ReactNode } from "react";
import { getRegistryItem } from "~/lib/registry";

/** Registry sources, which the docs describe. */
const REGISTRY_SRC = path.join(process.cwd(), "../../packages/registry/src");

const generator = createGenerator({
  tsconfigPath: path.join(process.cwd(), "tsconfig.json"),
  cache: createFileSystemGeneratorCache(".next/fumadocs-typescript"),
});

async function code(value: string): Promise<ReactNode> {
  const highlighted = await highlight(value, {
    lang: "ts",
    structure: "inline",
    defaultColor: false,
    themes: { light: "github-light", dark: "github-dark" },
  });
  return (
    <span className="shiki">
      <code>{highlighted}</code>
    </span>
  );
}

/** JSDoc text with `inline code`; nothing else of Markdown is used in prop comments. */
function text(value: string): ReactNode {
  if (!value) return undefined;
  return value
    .split(/(`[^`]+`)/)
    .map((part, index) =>
      part.startsWith("`") && part.endsWith("`") ? <code key={index}>{part.slice(1, -1)}</code> : part,
    );
}

function defaultValue(tags: RawTag[]) {
  return tags.find((tag) => tag.name === "defaultValue" || tag.name === "default")?.text.trim();
}

/** What a prop that holds an element in React is in the native Astro version, read from its source. */
function inAstro(name: string, source: string) {
  if (name === "children") return /<slot\s*(?:\/>|>)/.test(source) ? "The default slot in Astro." : "";
  if (source.includes(`<slot name="${name}"`)) return "A slot in Astro.";
  const type = new RegExp(`^  ${name}\\??: (.*)\\(props: any\\) => any`, "m").exec(source)?.[1];
  if (type === undefined) return "";
  return type.startsWith("string") ? "Text or a component in Astro." : "A component in Astro.";
}

interface Row {
  name: string;
  type: ReactNode;
  description?: ReactNode;
  default?: ReactNode;
  required: boolean;
  deprecated: boolean;
}

/**
 * The props table of a registry component, read at build time from its TypeScript
 * type and JSDoc comments. `path` is relative to packages/registry/src.
 * Every prop shows its full type, default and description at once.
 */
export async function AutoTypeTable({ path: file, name }: { path: string; name: string }) {
  const docs = await generator.generateTypeTable({ path: path.join(REGISTRY_SRC, file), name });
  const item = await getRegistryItem(path.basename(file, ".tsx"));
  const astro = item.files
    .filter((source) => source.ui === "astro")
    .map((source) => source.content)
    .join("\n");
  return docs.map(async (doc) => {
    const rows = await Promise.all(
      doc.entries.map(async (entry): Promise<Row> => {
        const fallback = defaultValue(entry.tags);
        return {
          name: entry.name,
          type: await code(entry.type.replace(/ \| undefined$/, "")),
          description: text(
            [entry.description, entry.type.includes("ReactNode") && inAstro(entry.name, astro)]
              .filter(Boolean)
              .join(" "),
          ),
          default: fallback ? await code(fallback) : undefined,
          required: entry.required,
          deprecated: entry.deprecated,
        };
      }),
    );
    return <PropsTable key={doc.id} rows={rows} />;
  });
}

function PropsTable({ rows }: { rows: Row[] }) {
  return (
    <table className="text-sm">
      <thead>
        <tr>
          <th>Prop</th>
          <th>Type</th>
          <th>Default</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.name} className="align-top">
            <td className="min-w-40">
              <code className={row.deprecated ? "line-through" : undefined}>
                {row.name}
                {row.required && <span className="text-fd-primary">*</span>}
              </code>
              {row.description && <p className="mt-1.5 mb-0 text-fd-muted-foreground">{row.description}</p>}
            </td>
            <td>{row.type}</td>
            <td>{row.default ?? <span className="text-fd-muted-foreground">–</span>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
