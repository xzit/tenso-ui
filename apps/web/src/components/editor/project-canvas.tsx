"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PreviewFrame, type Viewport } from "~/components/preview/preview-frame";
import type { ProjectPage } from "~/lib/project";
import type { BlockRect, PreviewMode } from "~/lib/preview-protocol";

/** Address of a /preview/blocks frame that starts with these blocks. */
export function blocksPreviewSrc(blocks: string[]) {
  return `/preview/blocks?blocks=${blocks.join(",")}`;
}

/**
 * The page being edited, drawn as one preview frame holding all of its blocks, so a
 * tablet or mobile width shows one device and a navbar's menu can open over the page.
 * Shared by /themes and /builder; only their side panels differ. The frame reports
 * where each block sits, and the outline of the selected block is drawn over it.
 */
export function ProjectCanvas({
  page,
  theme,
  mode,
  viewport,
  titles: _titles,
  selected,
  scrollRequest,
  empty,
}: {
  page: ProjectPage | undefined;
  theme: string;
  mode: PreviewMode;
  viewport: Viewport;
  titles: Record<string, string>;
  /** Index of the highlighted block. */
  selected?: number;
  /** Scrolls to a block; the counter lets the same block be requested twice. */
  scrollRequest?: { index: number; count: number };
  empty?: React.ReactNode;
}) {
  const blocks = page?.blocks ?? [];
  const [rects, setRects] = useState<BlockRect[]>([]);
  const [frameHeight, setFrameHeight] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const frameBox = useRef<HTMLDivElement>(null);
  const scale = useRef(1);
  // The request still waiting for its block to be measured; each one scrolls once.
  const pending = useRef<{ index: number; count: number }>(undefined);
  // The first blocks go in the address; later changes go by message, so the frame never reloads.
  const [initialSrc] = useState(() => blocksPreviewSrc(blocks));

  useEffect(() => {
    pending.current = scrollRequest;
  }, [scrollRequest]);

  // Scrolls the canvas itself, by the block's position in the frame, once the frame has
  // measured the new block and grown to hold it.
  useEffect(() => {
    const request = pending.current;
    const container = scroller.current;
    const box = frameBox.current;
    const rect = request && rects[request.index];
    if (!request || !container || !box || !rect || rects.length !== blocks.length) return;
    const top =
      box.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop +
      rect.top * scale.current;
    const target = Math.max(0, top - 16);
    if (target > container.scrollHeight - container.clientHeight + 1) return; // Not grown yet.
    pending.current = undefined;
    container.scrollTo({ top: target, behavior: "smooth" });
  }, [rects, frameHeight, blocks.length, scrollRequest]);

  return (
    <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto bg-fd-muted/50 p-4 md:p-6">
      {blocks.length === 0 && (
        <div className="flex min-h-full flex-col items-center justify-center gap-6 rounded-lg border border-dashed p-6 text-sm text-fd-muted-foreground">
          {empty ?? <p className="text-center">This page has no blocks yet.</p>}
        </div>
      )}
      {/* Kept mounted while the page is empty, so adding the first block doesn't reload it. */}
      <div ref={frameBox} className={cn(blocks.length === 0 && "hidden")}>
        <PreviewFrame
          src={initialSrc}
          title={`${page?.route ?? "Page"} preview`}
          appearance={{ theme, mode }}
          viewport={viewport}
          initialHeight={800}
          loading="eager"
          blocks={blocks}
          onBlockRects={setRects}
          onHeight={setFrameHeight}
          className={cn(viewport === "desktop" && "shadow-sm")}
          overlay={(frameScale) => {
            scale.current = frameScale;
            const rect = selected === undefined ? undefined : rects[selected];
            return (
              rect &&
              selected! < blocks.length && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 outline-2 -outline-offset-2 outline-fd-primary"
                  style={{ top: rect.top * frameScale, height: rect.height * frameScale }}
                />
              )
            );
          }}
        />
      </div>
    </div>
  );
}
