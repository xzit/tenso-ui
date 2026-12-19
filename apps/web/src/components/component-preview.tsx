import {
  CodeBlockTab,
  CodeBlockTabs,
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
} from "@fumadocs/base-ui/components/codeblock";
import { ServerCodeBlock } from "@fumadocs/base-ui/components/codeblock.rsc";
import { Tab, Tabs } from "@fumadocs/base-ui/components/tabs";
import { DEFAULT_THEME, encodeThemeId } from "@tenso-ui/core";
import { DocsPreview } from "~/components/preview/docs-preview";
import { PACKAGE_MANAGER_GROUP, PACKAGE_MANAGERS } from "~/lib/package-managers";
import { getRegistryItem, withDefaultAliases } from "~/lib/registry";

/**
 * Live preview and source of a registry item. `height` is the starting height; the frame then
 * follows its content. With `variant` it shows only the preview, with no Code tab, for pages
 * that compare looks of one item in their own tabs (`<Tab className="p-0">`): "default" is the item as it is, any other value a variant the
 * preview registry lists (e.g. "dark"). `color` fixes the preview's theme color (a theme
 * color id such as "blue") on the default theme, for examples that need one.
 */
export async function ComponentPreview({
  name,
  variant,
  color,
  height = 360,
}: {
  name: string;
  variant?: string;
  color?: string;
  height?: number;
}) {
  const item = await getRegistryItem(name);
  const theme = color ? encodeThemeId({ ...DEFAULT_THEME, color }) : undefined;
  if (variant) {
    // Meant for a <Tab className="p-0"> of its own, which gives it the border.
    return (
      <DocsPreview
        name={name}
        variant={variant}
        title={`${item.title ?? name} preview, ${variant}`}
        theme={theme}
        height={height}
        viewports={item.type === "registry:block"}
      />
    );
  }
  return (
    <Tabs items={["Preview", "Code"]}>
      <Tab value="Preview" className="p-0">
        <DocsPreview
          name={name}
          title={`${item.title ?? name} preview`}
          theme={theme}
          height={height}
          viewports={item.type === "registry:block"}
        />
      </Tab>
      <Tab value="Code">
        {item.files.map((file) => (
          <ServerCodeBlock
            key={file.target}
            lang="tsx"
            code={withDefaultAliases(file.content)}
            codeblock={{ title: withDefaultAliases(file.target) }}
          />
        ))}
      </Tab>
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
