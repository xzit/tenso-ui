"use client";

import { Palette } from "lucide-react";
import { use, useEffect, useMemo, useState } from "react";
import { browser } from "react-dom";
import { initProject, replaceUrl, useProject } from "~/lib/project-store";
import { DEFAULT_PROJECT, projectSearch, THEME_EXAMPLE_PAGES } from "~/lib/project";
import { themeCss } from "~/lib/theme-css";
import { CanvasToolbar } from "./canvas-toolbar";
import { CliCommandBox, CommandBox } from "./command-box";
import { PanelSection } from "./controls";
import { EditorMain, EditorPanel, EditorShell } from "./editor-shell";
import { GetCodeButton } from "./get-code";
import { MobilePanels } from "./mobile-panels";
import { RouteTabs } from "./page-tabs";
import { ProjectMenu } from "./project-menu";
import { ProjectCanvas } from "./project-canvas";
import { ThemePanel } from "./theme-panel";
import type { EditorCategory } from "./types";
import { usePreviewSettings } from "./use-preview-settings";

const EXAMPLE_ROUTES = THEME_EXAMPLE_PAGES.map((page) => page.route);

/**
 * /themes: the theme controls beside fixed example pages. Only the theme is
 * shared with /builder; the examples are never part of the project.
 */
export function ThemesEditor({ catalog }: { catalog: EditorCategory[] }) {
  use(browser("The project and theme are stored in localStorage."));
  const blocks = useMemo(() => catalog.flatMap((category) => category.blocks), [catalog]);
  useState(() => initProject({ blocks, pagesFromUrl: false }));
  const titles = useMemo(() => Object.fromEntries(blocks.map((block) => [block.name, block.title])), [blocks]);

  const [project, update] = useProject();
  const settings = usePreviewSettings(EXAMPLE_ROUTES);
  const page = THEME_EXAMPLE_PAGES.find((entry) => entry.route === settings.route);

  useEffect(() => {
    replaceUrl(`/themes${projectSearch(project, { pages: false })}`);
  }, [project]);

  const themePanel = (
    <ThemePanel theme={project.theme} onChange={(theme) => update((current) => ({ ...current, theme }))} />
  );
  const getCode = (
    <GetCodeButton description="Apply this theme to a tenso/ui project, or copy its CSS variables.">
      <PanelSection title="Apply to your project">
        <CliCommandBox commands={[`theme use ${project.theme}`]} />
        <p className="text-xs text-fd-muted-foreground">
          Writes the variables to your CSS file and installs the fonts.
        </p>
      </PanelSection>
      <PanelSection title="CSS variables">
        <CommandBox title="globals.css" code={themeCss(project.theme)} />
        <p className="text-xs text-fd-muted-foreground">
          Put the <code>@import</code> lines at the top of your CSS file and the <code>@layer base</code> block at the
          end, after the token layer. Install the fonts yourself.
        </p>
      </PanelSection>
    </GetCodeButton>
  );

  return (
    <EditorShell
      mobile={
        <MobilePanels
          className="md:hidden"
          panels={[{ id: "theme", label: "Theme", icon: Palette, render: () => themePanel }]}
        />
      }
    >
      <EditorPanel label="Theme">
        <div className="p-4">{themePanel}</div>
      </EditorPanel>
      <EditorMain>
        <CanvasToolbar
          start={<RouteTabs routes={EXAMPLE_ROUTES} route={settings.route} onSelect={settings.setRoute} />}
          viewport={settings.viewport}
          onViewport={settings.setViewport}
          mode={settings.mode}
          onMode={settings.setMode}
          actions={
            <>
              {getCode}
              <ProjectMenu
                resetDescription="The theme goes back to the default. Your pages in the builder stay as they are."
                onReset={() => update((current) => ({ ...current, theme: DEFAULT_PROJECT.theme }))}
              />
            </>
          }
        />
        <ProjectCanvas
          page={page}
          theme={project.theme}
          mode={settings.mode}
          viewport={settings.viewport}
          titles={titles}
        />
      </EditorMain>
    </EditorShell>
  );
}
