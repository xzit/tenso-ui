import path from "node:path";
import { highlight } from "fumadocs-core/highlight";
import { createFileSystemGeneratorCache, createGenerator, type RawTag } from "fumadocs-typescript";
import type { ReactNode } from "react";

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
  return docs.map(async (doc) => {
    const rows = await Promise.all(
      doc.entries.map(async (entry): Promise<Row> => {
        const fallback = defaultValue(entry.tags);
        return {
          name: entry.name,
          type: await code(entry.type.replace(/ \| undefined$/, "")),
          description: text(entry.description),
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
