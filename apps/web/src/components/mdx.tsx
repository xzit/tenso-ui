import { Accordion, Accordions } from "@fumadocs/base-ui/components/accordion";
import { Step, Steps } from "@fumadocs/base-ui/components/steps";
import { Tab, Tabs } from "@fumadocs/base-ui/components/tabs";
import defaultMdxComponents from "@fumadocs/base-ui/mdx";
import type { MDXComponents } from "mdx/types";
import { AutoTypeTable } from "./auto-type-table";
import { BlockGrid } from "./block-grid";
import { CliCommand, CliInstallCommand, ComponentPreview, InstallCommand } from "./component-preview";
import { SectionIndex } from "./section-index";

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    Accordion,
    Accordions,
    AutoTypeTable,
    BlockGrid,
    CliCommand,
    CliInstallCommand,
    ComponentPreview,
    InstallCommand,
    SectionIndex,
    Step,
    Steps,
    Tab,
    Tabs,
    ...components,
  };
}
