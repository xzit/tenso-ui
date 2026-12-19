"use client";

import { cn } from "@/lib/utils";
import { PREVIEW_SIZE } from "~/lib/previews";
import { usePreviewMode, usePreviewViewport } from "~/lib/preview-settings";
import { ModeToggle } from "./mode-toggle";
import { PreviewFrame } from "./preview-frame";
import { ViewportToggle } from "./viewport-toggle";

/**
 * Smallest height of the docs preview, the same for every component and width, so a
 * small one (a button, a navbar) has room around it and a navbar's menu has room to open.
 */
const MIN_HEIGHT = 480;

/**
 * Largest height of the desktop preview, as the block screenshots' aspect ratio (16:10), so
 * a long block (long-form, a whole page) doesn't push the page down; the rest scrolls inside.
 */
const MAX_ASPECT_RATIO = PREVIEW_SIZE.width / PREVIEW_SIZE.height;

/**
 * Share of the window's height a whole tablet or mobile screen is scaled down to fit in.
 * Below 0.8 so the tab's bar and the site's header fit too.
 */
const DEVICE_FIT = 0.75;

/**
 * The docs Preview tab: one component or block, centered in a frame at least MIN_HEIGHT
 * tall. At desktop width it is no taller than MAX_ASPECT_RATIO allows; tablet and mobile
 * show the device's whole screen (3:4, about 9:19.5) scaled down to DEVICE_FIT of the
 * window, on a muted backdrop so their edges show. Blocks get a width switch; primitives
 * stay at desktop width. The light/dark switch is the preview's own, apart from the
 * site's mode. Both switches are remembered (lib/preview-settings.ts).
 */
export function DocsPreview({
  name,
  title,
  variant,
  theme,
  height,
  viewports = true,
}: {
  name: string;
  /** A variant the preview registry lists for `name`, such as "dark". "default" is the item itself. */
  variant?: string;
  title: string;
  /** Theme id to show the preview in. Left out, it uses the default theme. */
  theme?: string;
  height: number;
  viewports?: boolean;
}) {
  // Remembered across pages and tabs, shared by every docs preview, apart from the editors.
  const [viewport, setViewport] = usePreviewViewport("docs");
  const [mode, setMode] = usePreviewMode("docs");
  const device = viewports && viewport !== "desktop";
  return (
    <div className="flex flex-col">
      {/* The tab has no padding of its own, so the bar keeps the buttons off its edges. */}
      <div className="flex items-center justify-end gap-2 border-b px-3 py-2">
        {viewports && <ViewportToggle value={viewport} onChange={setViewport} />}
        <ModeToggle value={mode} onChange={setMode} />
      </div>
      <div
        className={cn("overflow-hidden", device ? "bg-fd-muted p-6" : mode === "dark" ? "bg-neutral-950" : "bg-white")}
      >
        <PreviewFrame
          src={`/preview/${variant && variant !== "default" ? `${name}/${variant}` : name}?center`}
          title={title}
          appearance={{ theme: theme ?? null, mode }}
          viewport={viewports ? viewport : "desktop"}
          // Primitives show at their real size; blocks render at desktop width and scale down.
          actualSize={!viewports}
          initialHeight={height}
          minHeight={MIN_HEIGHT}
          maxAspectRatio={MAX_ASPECT_RATIO}
          fitDevice={DEVICE_FIT}
        />
      </div>
    </div>
  );
}
