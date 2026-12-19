import { Card, Cards } from "@fumadocs/base-ui/components/card";
import type { Node } from "fumadocs-core/page-tree";
import { source } from "~/lib/source";

type Entry = { title: string; description?: string; url: string };
type Group = { title?: string; entries: Entry[] };

/** Whether any page under the node lives in the section, e.g. under `/docs/blocks`. */
function inSection(node: Node, prefix: string): boolean {
  if (node.type === "page") return node.url.startsWith(prefix);
  if (node.type === "folder") return node.children.some((child) => inSection(child, prefix));
  return false;
}

function entryFor(url: string): Entry | undefined {
  const page = source.getPages().find((item) => item.url === url);
  if (page) return { title: page.data.title, description: page.data.description, url };
}

/**
 * Overview of a docs section (`blocks` or `primitives`): every page in the sidebar's order,
 * as cards with only a title and a description, under the sidebar's separators. A category
 * folder shows as its card page. Links back to the overview itself are skipped.
 */
export function SectionIndex({ section }: { section: "blocks" | "primitives" }) {
  const folder = source
    .getPageTree()
    .children.find((node) => node.type === "folder" && inSection(node, `/docs/${section}/`));
  const groups: Group[] = [{ entries: [] }];
  const add = (node: Node) => {
    let url: string | undefined;
    if (node.type === "separator") {
      groups.push({ title: typeof node.name === "string" ? node.name : undefined, entries: [] });
      return;
    }
    if (node.type === "folder") url = node.index?.url;
    else url = node.url;
    if (!url || url === `/docs/${section}`) return;
    const entry = entryFor(url);
    if (entry) groups.at(-1)!.entries.push(entry);
  };
  if (folder?.type === "folder") folder.children.forEach(add);
  return (
    <div className="flex flex-col gap-8">
      {groups
        .filter((group) => group.entries.length > 0)
        .map((group, i) => (
          <section key={group.title ?? i} className="flex flex-col gap-4">
            {group.title && <h2 className="!my-0 text-lg font-semibold">{group.title}</h2>}
            <Cards className="!my-0">
              {group.entries.map((entry) => (
                <Card key={entry.url} href={entry.url} title={entry.title} description={entry.description} />
              ))}
            </Cards>
          </section>
        ))}
    </div>
  );
}
