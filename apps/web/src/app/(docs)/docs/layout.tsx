import { DocsLayout } from "@fumadocs/base-ui/layouts/notebook";
import { DocsHeader } from "~/components/docs-header";
import { baseOptions } from "~/lib/layout.shared";
import { source } from "~/lib/source";

/**
 * Docs use the Notebook layout with the bar on top (`nav.mode: "top"`), so it spans the
 * page like the Home bar. `DocsHeader` replaces the Notebook header to look like Home's,
 * and the layout width matches Home's 1400px.
 *
 * Documentation, Blocks and Primitives are root folders, so the sidebar shows only the
 * current section. The top bar links to the three sections like Home's and marks the
 * current one; the sidebar also opens with a section switcher (layout tabs), which is the
 * quick way to switch on mobile, where the top bar's links sit in its menu. Each section's
 * icon gets its own color.
 */
/** Icon colors of the section tabs, by the section's folder under content/docs. */
const sectionColors: Record<string, string> = {
  "(guide)": "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  blocks: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  primitives: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  const base = baseOptions();
  return (
    <DocsLayout
      {...base}
      nav={{ ...base.nav, mode: "top" }}
      tree={source.getPageTree()}
      tabs={{
        transform: (option, node) => {
          const folder = source.getNodeMeta(node)?.path.split("/")[0];
          const color = folder ? sectionColors[folder] : undefined;
          if (!color || !node.icon) return option;
          return {
            ...option,
            icon: (
              <span
                className={`flex size-full items-center justify-center rounded-md border p-1 [&_svg]:size-full ${color}`}
              >
                {node.icon}
              </span>
            ),
          };
        },
      }}
      slots={{ header: DocsHeader }}
      containerProps={{ className: "[--fd-layout-width:1400px]" }}
    >
      {children}
    </DocsLayout>
  );
}
