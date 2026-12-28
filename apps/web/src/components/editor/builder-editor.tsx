"use client";

import { Tabs } from "@base-ui/react/tabs";
import { Layers, LayoutGrid, Palette } from "lucide-react";
import { use, useEffect, useMemo, useState } from "react";
import { browser } from "react-dom";
import {
  DEFAULT_PROJECT,
  isLayoutSlot,
  layoutCode,
  pageCode,
  projectSearch,
  withLayout,
  type LayoutSlot,
  type Project,
  type ProjectLayout,
} from "~/lib/project";
import type { PageTemplate } from "~/lib/templates";
import { initProject, replaceUrl, useProject } from "~/lib/project-store";
import { AppPicker, useCreateApp } from "./app-picker";
import { BlockCatalog } from "./block-catalog";
import { CanvasToolbar } from "./canvas-toolbar";
import { CliCommandBox } from "./command-box";
import { PanelSection, smallButton } from "./controls";
import { EditorMain, EditorPanel, EditorShell } from "./editor-shell";
import { GetCodeButton } from "./get-code";
import { LayersPanel } from "./layers-panel";
import { MobilePanels } from "./mobile-panels";
import { PageTabs } from "./page-tabs";
import { ProjectMenu } from "./project-menu";
import { ProjectCanvas } from "./project-canvas";
import { TemplateGrid } from "./template-grid";
import { ThemePanel } from "./theme-panel";
import type { EditorCategory, PreviewImages } from "./types";
import { usePreviewSettings } from "./use-preview-settings";

const PANELS = ["blocks", "layers", "theme"] as const;
type Panel = (typeof PANELS)[number];

/** A page block by its index, or the layout's navbar or footer. */
type Selection = number | LayoutSlot | undefined;

/** Where a selection sits in the frame, which draws the navbar, the page's blocks, then the footer. */
function frameIndex(selection: Selection, layout: ProjectLayout, pageLength: number): number | undefined {
  const offset = layout.navbar ? 1 : 0;
  if (selection === "navbar") return layout.navbar ? 0 : undefined;
  if (selection === "footer") return layout.footer ? offset + pageLength : undefined;
  return selection === undefined ? undefined : selection + offset;
}

/**
 * /builder: one sidebar on the left with Blocks, Layers and Theme tabs, and the
 * canvas with its toolbar (pages, preview controls, Get code and a menu with
 * Copy link and Start over). Every page renders inside the project's layout:
 * one navbar and one footer, which a pick from those categories replaces.
 * An empty page, such as a new one, shows the page templates on the canvas.
 * On smaller screens the tabs move to a tab bar under the canvas.
 */
export function BuilderEditor({
  catalog,
  templateImages,
}: {
  catalog: EditorCategory[];
  /** Template screenshots by template id. */
  templateImages: Record<string, PreviewImages>;
}) {
  use(browser("The project is stored in localStorage."));
  const blocks = useMemo(() => catalog.flatMap((category) => category.blocks), [catalog]);
  useState(() => initProject({ blocks, pagesFromUrl: true }));
  const titles = useMemo(() => Object.fromEntries(blocks.map((block) => [block.name, block.title])), [blocks]);
  const categories = useMemo(() => new Map(blocks.map((block) => [block.name, block.category])), [blocks]);

  const [project, update] = useProject();
  const settings = usePreviewSettings(project.pages.map((page) => page.route));
  const page = project.pages.find((entry) => entry.route === settings.route);
  const [panel, setPanel] = useState<Panel>("blocks");
  const [selected, setSelected] = useState<Selection>();
  const [scrollRequest, setScrollRequest] = useState<{ index: number; count: number }>();
  const pageBlocks = page?.blocks ?? [];
  // An empty page shows the templates, so the layout appears with the first block.
  const framed = page && {
    route: page.route,
    blocks: pageBlocks.length > 0 ? withLayout(project.layout, pageBlocks) : [],
  };

  useEffect(() => {
    replaceUrl(`/builder${projectSearch(project, { pages: true })}`);
  }, [project]);

  /** Selects a block and scrolls the canvas to it, given the layout and page length it will have. */
  function scrollTo(selection: Selection, layout = project.layout, pageLength = pageBlocks.length) {
    setSelected(selection);
    const index = frameIndex(selection, layout, pageLength);
    if (index !== undefined) setScrollRequest((previous) => ({ index, count: (previous?.count ?? 0) + 1 }));
  }

  function setBlocks(route: string, next: string[]) {
    update((current) => ({
      ...current,
      pages: current.pages.map((entry) => (entry.route === route ? { ...entry, blocks: next } : entry)),
    }));
  }

  function setLayoutSlot(slot: LayoutSlot, name: string | null) {
    update((current) => ({ ...current, layout: { ...current.layout, [slot]: name } }));
  }

  /** Adds a block after the selected one, or, for a navbar or footer, replaces the layout's. */
  function addBlock(name: string) {
    if (!page) return;
    const category = categories.get(name);
    if (isLayoutSlot(category)) {
      const layout = { ...project.layout, [category]: name };
      setLayoutSlot(category, name);
      scrollTo(category, layout);
      return;
    }
    const at = selected === "navbar" ? 0 : typeof selected === "number" ? selected + 1 : page.blocks.length;
    const next = [...page.blocks];
    next.splice(at, 0, name);
    setBlocks(page.route, next);
    scrollTo(at, project.layout, next.length);
  }

  function selectPage(route: string) {
    settings.setRoute(route);
    setSelected(undefined);
  }

  function editPages(change: (project: Project) => Project, nextRoute?: string) {
    update(change);
    if (nextRoute) selectPage(nextRoute);
  }

  /** Fills the page on the canvas with a template's blocks; the page keeps its route. */
  function fillPage(template: PageTemplate) {
    if (!page) return;
    setBlocks(page.route, [...template.blocks]);
    setSelected(undefined);
  }

  const themePanel = (
    <ThemePanel theme={project.theme} onChange={(theme) => update((current) => ({ ...current, theme }))} />
  );
  const layers = (onSelect: (selection: number | LayoutSlot) => void) => (
    <LayersPanel
      blocks={pageBlocks}
      layout={project.layout}
      titles={titles}
      selected={selected}
      onSelect={onSelect}
      onChange={(next, nextSelected) => {
        if (!page) return;
        setBlocks(page.route, next);
        setSelected(nextSelected);
      }}
      onRemoveSlot={(slot) => {
        setLayoutSlot(slot, null);
        if (selected === slot) setSelected(undefined);
      }}
    />
  );
  const layersPanel = (onSelect: (selection: number | LayoutSlot) => void) => (
    <PanelSection title={`Layers of ${settings.route}`}>{layers(onSelect)}</PanelSection>
  );

  return (
    <EditorShell
      mobile={
        // Below md the sidebar's three tabs move to the bar; from md up the sidebar shows.
        <MobilePanels
          className="md:hidden"
          panels={[
            {
              id: "blocks",
              label: "Blocks",
              icon: LayoutGrid,
              // Adding a block closes the sheet so the canvas shows where it landed.
              render: (close) => (
                <BlockCatalog
                  catalog={catalog}
                  layout={project.layout}
                  onAdd={(name) => {
                    addBlock(name);
                    close();
                  }}
                />
              ),
            },
            {
              id: "layers",
              label: "Layers",
              icon: Layers,
              render: (close) =>
                layersPanel((selection) => {
                  scrollTo(selection);
                  close();
                }),
            },
            { id: "theme", label: "Theme", icon: Palette, render: () => themePanel },
          ]}
        />
      }
    >
      <EditorPanel label="Blocks, layers and theme">
        {/* contents: the list and the panels stay direct children of the scrolling aside. */}
        <Tabs.Root value={panel} onValueChange={(next) => setPanel(next as Panel)} className="contents">
          <Tabs.List aria-label="Panel" className="grid h-12 shrink-0 grid-cols-3 border-b text-sm">
            {PANELS.map((entry) => (
              <Tabs.Tab
                key={entry}
                value={entry}
                className="border-b-2 border-transparent text-fd-muted-foreground capitalize outline-none focus-visible:ring-2 focus-visible:ring-fd-ring focus-visible:ring-inset data-active:border-fd-primary data-active:text-fd-foreground"
              >
                {entry}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          <Tabs.Panel value="blocks" className="p-4 outline-none">
            <BlockCatalog catalog={catalog} layout={project.layout} onAdd={addBlock} />
          </Tabs.Panel>
          <Tabs.Panel value="layers" className="p-4 outline-none">
            {layersPanel((selection) => scrollTo(selection))}
          </Tabs.Panel>
          <Tabs.Panel value="theme" className="p-4 outline-none">
            {themePanel}
          </Tabs.Panel>
        </Tabs.Root>
      </EditorPanel>
      <EditorMain>
        <CanvasToolbar
          start={
            <PageTabs
              project={project}
              route={settings.route}
              onSelect={selectPage}
              onAdd={(route) =>
                editPages((current) => ({ ...current, pages: [...current.pages, { route, blocks: [] }] }), route)
              }
              onRename={(from, to) =>
                editPages(
                  (current) => ({
                    ...current,
                    pages: current.pages.map((entry) => (entry.route === from ? { ...entry, route: to } : entry)),
                  }),
                  to,
                )
              }
              onRemove={(route) =>
                editPages((current) => ({ ...current, pages: current.pages.filter((entry) => entry.route !== route) }))
              }
            />
          }
          viewport={settings.viewport}
          onViewport={settings.setViewport}
          mode={settings.mode}
          onMode={settings.setMode}
          actions={
            <>
              <GetCodeButton description="Start a new project with these pages, or add them to one you have.">
                <Commands project={project} />
              </GetCodeButton>
              <ProjectMenu
                resetDescription="You get one empty page, the default navbar and footer, and the default theme. Your pages, layout and theme here will be replaced."
                onReset={() => editPages(() => DEFAULT_PROJECT, DEFAULT_PROJECT.pages[0]!.route)}
              />
            </>
          }
        />
        <ProjectCanvas
          page={framed}
          theme={project.theme}
          mode={settings.mode}
          viewport={settings.viewport}
          titles={titles}
          selected={frameIndex(selected, project.layout, pageBlocks.length)}
          scrollRequest={scrollRequest}
          empty={
            <>
              <div className="flex flex-col gap-1 text-center">
                <p className="text-base font-medium text-fd-foreground">Start this page from a template</p>
                <p>Or add blocks one by one from the Blocks tab.</p>
              </div>
              <TemplateGrid
                mode={settings.mode}
                images={templateImages}
                onPick={fillPage}
                className="w-full max-w-3xl"
              />
            </>
          }
        />
      </EditorMain>
    </EditorShell>
  );
}

/** Same underline as the editor's panel tabs (Blocks, Layers, Theme), sized to the label. */
const commandTab =
  "-mb-px h-10 border-b-2 border-transparent px-1 text-fd-muted-foreground outline-none hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring focus-visible:ring-inset data-active:border-fd-primary data-active:text-fd-foreground";

function Commands({ project }: { project: Project }) {
  const pages = project.pages
    .map((page) => ({ route: page.route, code: pageCode(page.blocks) }))
    .filter((page): page is { route: string; code: string } => page.code !== null);
  const layout = layoutCode(project.layout);
  const skipped = project.pages.length - pages.length;
  const [app, setApp] = useCreateApp();
  if (pages.length === 0) {
    return (
      <PanelSection title="Commands">
        <p className="text-xs text-fd-muted-foreground">Add a block to a page to get its command.</p>
      </PanelSection>
    );
  }
  const create = [
    `create --app ${app === "astro-native" ? "astro --ui astro" : app}`,
    ...(layout ? [`--layout ${layout}`] : []),
    ...pages.map((page) => `--page ${page.route}=${page.code}`),
    `--theme ${project.theme}`,
  ].join(" \\\n  ");
  // In an existing project the theme, the layout and the pages are separate commands, so people copy only what they
  // need: a project may already have its theme or its layout, while pages keep coming.
  return (
    <Tabs.Root defaultValue="new" className="flex min-w-0 flex-col gap-4">
      <Tabs.List aria-label="Project" className="flex gap-4 border-b text-sm">
        {[
          { value: "new", label: "New project" },
          { value: "existing", label: "Existing project" },
        ].map((tab) => (
          <Tabs.Tab key={tab.value} value={tab.value} className={commandTab}>
            {tab.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      <Tabs.Panel value="new" className="flex min-w-0 flex-col gap-5 outline-none">
        <PanelSection title="Framework">
          <AppPicker value={app} onChange={setApp} />
        </PanelSection>
        <PanelSection title="Command">
          <CliCommandBox commands={[create]} />
          <p className="text-xs text-fd-muted-foreground">
            Sets up the framework with the theme, the layout and every page.
          </p>
        </PanelSection>
      </Tabs.Panel>
      <Tabs.Panel value="existing" className="flex min-w-0 flex-col gap-5 outline-none">
        <PanelSection title="Theme">
          <CliCommandBox commands={[`theme use ${project.theme}`]} />
          <p className="text-xs text-fd-muted-foreground">Skip it to keep the theme you have.</p>
        </PanelSection>
        {layout && (
          <PanelSection title="Layout">
            <CliCommandBox commands={[`add layout ${layout}`]} />
            <p className="text-xs text-fd-muted-foreground">
              Once per project, before the pages. Skip it to keep the layout you have.
            </p>
          </PanelSection>
        )}
        <PanelSection title="Pages">
          <CliCommandBox commands={pages.map((page) => `add page ${page.route} ${page.code}`)} />
          {skipped > 0 && (
            <p className="text-xs text-fd-muted-foreground">
              {skipped === 1 ? "One page has" : `${skipped} pages have`} no blocks yet, so the commands leave it out.
            </p>
          )}
        </PanelSection>
      </Tabs.Panel>
    </Tabs.Root>
  );
}
