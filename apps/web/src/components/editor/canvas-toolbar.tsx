"use client";

import type { ReactNode } from "react";
import type { Viewport } from "~/components/preview/preview-frame";
import { ModeToggle } from "~/components/preview/mode-toggle";
import { ViewportToggle } from "~/components/preview/viewport-toggle";
import type { PreviewMode } from "~/lib/preview-protocol";

/** The bar above the canvas: page controls on the left, preview controls on the right. */
export function CanvasToolbar({
  start,
  viewport,
  onViewport,
  mode,
  onMode,
  actions,
}: {
  start: ReactNode;
  viewport: Viewport;
  onViewport: (viewport: Viewport) => void;
  mode: PreviewMode;
  onMode: (mode: PreviewMode) => void;
  /** Buttons after the preview controls, such as Get code. */
  actions?: ReactNode;
}) {
  return (
    // Each row is h-12, the same height as the sidebar's tab row, so their borders line up.
    <div className="flex flex-wrap items-center border-b">
      {/* Below md the page tabs get a row of their own, so they never squeeze into a column. */}
      <div className="flex h-12 min-w-0 flex-1 items-center max-md:basis-full max-md:border-b">{start}</div>
      {/* ml-auto keeps the preview controls on the right when they wrap below the page tabs. */}
      <div className="ml-auto flex h-12 items-center gap-2 px-3">
        <ViewportToggle value={viewport} onChange={onViewport} />
        <ModeToggle value={mode} onChange={onMode} />
        {actions}
      </div>
    </div>
  );
}
