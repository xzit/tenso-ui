import {
  CodeBlockTab,
  CodeBlockTabs,
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
} from "@fumadocs/base-ui/components/codeblock";
import { ServerCodeBlock } from "@fumadocs/base-ui/components/codeblock.rsc";
import { Tab, Tabs } from "@fumadocs/base-ui/components/tabs";
import { DocsPreview } from "~/components/preview/docs-preview";
import { PACKAGE_MANAGER_GROUP, PACKAGE_MANAGERS } from "~/lib/package-managers";
import { getRegistryItem, withDefaultAliases } from "~/lib/registry";

/** Component languages an item has source for, each in a tab. */
const SOURCES = [
  { ui: "react", title: "React" },
  { ui: "astro", title: "Astro" },
];

/**
 * Live preview and source of a registry item. `height` is the starting height; the frame then
 * follows its content.
 */
export async function ComponentPreview({ name, height = 360 }: { name: string; height?: number }) {
  const item = await getRegistryItem(name);
  return (
    <Tabs items={["Preview", ...SOURCES.map((source) => source.title)]}>
      <Tab value="Preview" className="p-0">
        <DocsPreview
          name={name}
          title={`${item.title ?? name} preview`}
          height={height}
          viewports={item.type === "registry:block"}
        />
      </Tab>
      {SOURCES.map(({ ui, title }) => (
        <Tab key={ui} value={title}>
          {item.files
            .filter((file) => !file.ui || file.ui === ui)
            .map((file) => (
              <ServerCodeBlock
                key={file.target}
                lang={file.target.split(".").at(-1)!}
                code={withDefaultAliases(file.content)}
                codeblock={{ title: withDefaultAliases(file.target) }}
              />
            ))}
        </Tab>
      ))}
    </Tabs>
  );
}

/** One bash block per package manager, in tabs that share a group, so a pick in one block switches every block and is remembered. */
function PackageManagerTabs({ code }: { code: (pm: (typeof PACKAGE_MANAGERS)[number]) => string }) {
  return (
    <CodeBlockTabs defaultValue="npm" groupId={PACKAGE_MANAGER_GROUP} persist>
      <CodeBlockTabsList>
        {PACKAGE_MANAGERS.map((pm) => (
          <CodeBlockTabsTrigger key={pm.name} value={pm.name}>
            {pm.name}
          </CodeBlockTabsTrigger>
        ))}
      </CodeBlockTabsList>
      {PACKAGE_MANAGERS.map((pm) => (
        <CodeBlockTab key={pm.name} value={pm.name}>
          <ServerCodeBlock lang="bash" code={code(pm)} />
        </CodeBlockTab>
      ))}
    </CodeBlockTabs>
  );
}

/**
 * Shows a `tenso-ui` package command once per package manager. Pass an array to show several
 * commands in one block, one per line. Always `tenso-ui`, never `tenso`: the runners download
 * a package by name, and `tenso` on npm is another package.
 */
export function CliCommand({ args }: { args: string | string[] }) {
  const commands = Array.isArray(args) ? args : [args];
  return <PackageManagerTabs code={(pm) => commands.map((command) => `${pm.run} tenso-ui ${command}`).join("\n")} />;
}

/** Installs the CLI as a dev dependency, once per package manager. */
export function CliInstallCommand() {
  return <PackageManagerTabs code={(pm) => `${pm.addDev} tenso-ui`} />;
}

export async function InstallCommand({ name }: { name: string }) {
  const item = await getRegistryItem(name);
  const needs = item.registryDependencies.filter((dep) => dep !== "utils");
  return (
    <>
      <CliCommand args={`add ${name}`} />
      {needs.length > 0 && <p className="text-sm text-fd-muted-foreground">Also installs {needs.join(", ")}.</p>}
    </>
  );
}
