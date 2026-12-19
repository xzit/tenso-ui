"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  appearanceHash,
  isPreviewMessage,
  PREVIEW_SOURCE,
  type BlockRect,
  type BlocksMessage,
  type PreviewAppearance,
  type ThemeMessage,
} from "~/lib/preview-protocol";
import { PREVIEW_SIZE } from "~/lib/previews";

export type Viewport = "desktop" | "tablet" | "mobile";

/**
 * Frame widths in CSS pixels. Desktop fills the space it has but never renders
 * narrower than the block screenshots (1280px, from previews.config.json);
 * tablet and mobile are fixed. A frame wider than its container is scaled
 * down to fit.
 */
export const VIEWPORT_WIDTHS: Record<Viewport, number> = { desktop: PREVIEW_SIZE.width, tablet: 768, mobile: 390 };

/**
 * Screen heights of the tablet (iPad, portrait) and mobile (iPhone 12 to 15) frames, in CSS
 * pixels, for `fitDevice`: 3:4 and about 9:19.5.
 */
export const DEVICE_HEIGHTS: Record<Exclude<Viewport, "desktop">, number> = { tablet: 1024, mobile: 844 };

export interface PreviewFrameProps {
  /** A /preview route, e.g. "/preview/hero-1". */
  src: string;
  title: string;
  appearance?: PreviewAppearance;
  viewport?: Viewport;
  /**
   * Desktop only: render at the container's own width instead of at least the screenshot
   * width, so small components (primitives) show at their real size, not scaled down.
   */
  actualSize?: boolean;
  /** Height before the preview reports its own. */
  initialHeight?: number;
  /**
   * Smallest height on screen, in CSS pixels of the page (after scaling), whatever the
   * content's height. Pair it with a `?center` src so small content sits in the middle.
   */
  minHeight?: number;
  /**
   * Largest height on screen, as a width / height ratio of the container (16 / 10 caps a
   * 1000px-wide container at 625px). Taller content scrolls inside the frame. `minHeight` wins.
   */
  maxAspectRatio?: number;
  /**
   * Tablet and mobile only: show the whole device screen (DEVICE_HEIGHTS tall, whatever the
   * content's height), scaled down to fit the container's width and this fraction of the
   * window's height. Taller content scrolls inside; `minHeight` and `maxAspectRatio` don't apply.
   */
  fitDevice?: number;
  /** Called with the content height the preview reports. */
  onHeight?: (height: number) => void;
  /** For a /preview/blocks frame: the blocks to show, sent by message after the first load. */
  blocks?: string[];
  /** For a /preview/blocks frame: where each block sits, in CSS pixels of the frame. */
  onBlockRects?: (rects: BlockRect[]) => void;
  /** Drawn over the frame, positioned like it; gets the scale from frame to screen pixels. */
  overlay?: (scale: number) => ReactNode;
  loading?: "lazy" | "eager";
  className?: string;
  frameClassName?: string;
}

const DEFAULT_APPEARANCE: PreviewAppearance = { theme: null, mode: "light" };

/**
 * An iframe of the /preview route at a desktop, tablet or mobile width, whose
 * height follows its content. The theme and color mode go in the URL hash for
 * the first paint and by postMessage after that, so changing them never
 * reloads the frame. Used by /themes, /builder and the docs Preview tab.
 */
export function PreviewFrame({
  src,
  title,
  appearance = DEFAULT_APPEARANCE,
  viewport = "desktop",
  actualSize = false,
  initialHeight = 360,
  minHeight = 0,
  maxAspectRatio,
  fitDevice,
  onHeight,
  blocks,
  onBlockRects,
  overlay,
  loading = "lazy",
  className,
  frameClassName,
}: PreviewFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [windowHeight, setWindowHeight] = useState(0);
  const [height, setHeight] = useState(initialHeight);
  // Bumped by the load event and by each "ready" message; every bump sends the theme and
  // blocks again, since a message sent before the preview listens is lost.
  const [ready, setReady] = useState(0);
  // The hash only matters for the first load; later changes go by message. It is taken when
  // the iframe first renders (after the container is measured, so on the client), not on the
  // server render, so a remembered dark mode is in the first paint instead of a light flash.
  const [initialSrc, setInitialSrc] = useState<string | null>(null);
  const onHeightRef = useRef(onHeight);
  const onBlockRectsRef = useRef(onBlockRects);
  useLayoutEffect(() => {
    onHeightRef.current = onHeight;
    onBlockRectsRef.current = onBlockRects;
  });

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    // A hidden container (display: none, as on an empty /builder page) reports 0. Keep the
    // last width then, so the iframe stays mounted and loaded instead of being dropped and
    // reloaded later with stale blocks.
    const observer = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? 0;
      setContainerWidth((previous) => (width > 0 ? width : previous));
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!fitDevice) return;
    const update = () => setWindowHeight(window.innerHeight);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [fitDevice]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== frameRef.current?.contentWindow) return;
      if (!isPreviewMessage(event.data)) return;
      if (event.data.type === "height") {
        setHeight(event.data.height);
        onHeightRef.current?.(event.data.height);
      } else if (event.data.type === "block-rects") {
        onBlockRectsRef.current?.(event.data.rects);
      } else if (event.data.type === "ready") {
        setReady((count) => count + 1);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const { theme, mode } = appearance;
  useEffect(() => {
    if (!ready) return;
    const message: ThemeMessage = { source: PREVIEW_SOURCE, type: "theme", theme, mode };
    frameRef.current?.contentWindow?.postMessage(message, location.origin);
  }, [ready, theme, mode]);

  const blocksKey = blocks?.join(",");
  useEffect(() => {
    if (!ready || blocksKey === undefined) return;
    const message: BlocksMessage = {
      source: PREVIEW_SOURCE,
      type: "blocks",
      blocks: blocksKey ? blocksKey.split(",") : [],
    };
    frameRef.current?.contentWindow?.postMessage(message, location.origin);
  }, [ready, blocksKey]);

  if (containerWidth > 0 && initialSrc === null) setInitialSrc(`${src}${appearanceHash(appearance)}`);

  const frameWidth =
    viewport !== "desktop"
      ? VIEWPORT_WIDTHS[viewport]
      : actualSize
        ? containerWidth
        : Math.max(containerWidth, VIEWPORT_WIDTHS.desktop);
  const deviceHeight = fitDevice && viewport !== "desktop" ? DEVICE_HEIGHTS[viewport] : null;
  const scale = Math.min(
    1,
    containerWidth > 0 ? containerWidth / frameWidth : 1,
    deviceHeight && windowHeight > 0 ? (windowHeight * fitDevice!) / deviceHeight : 1,
  );

  // Caps are in page pixels, so they're divided by the scale to get the frame's own pixels.
  const maxHeight = maxAspectRatio && containerWidth > 0 ? containerWidth / maxAspectRatio / scale : Infinity;
  const frameHeight = deviceHeight ?? Math.max(Math.min(height, Math.floor(maxHeight)), Math.ceil(minHeight / scale));
  const frameStyle: CSSProperties = {
    width: frameWidth,
    height: frameHeight,
    transform: scale === 1 ? undefined : `scale(${scale})`,
    transformOrigin: "top left",
  };

  const placeholderStyle = placeholderSize({
    viewport,
    actualSize,
    initialHeight,
    minHeight,
    maxAspectRatio,
    fitDevice,
  });

  return (
    <div ref={containerRef} className={cn("w-full", className)}>
      {containerWidth === 0 || initialSrc === null ? (
        // Keeps the space until the container is measured on the client, sized in CSS like
        // the frame will be, so the page doesn't jump when it appears.
        <div className="mx-auto" style={placeholderStyle} />
      ) : (
        <div
          className={cn(
            // clip, not hidden: a hidden box can still be scrolled by scrollIntoView and focus.
            "relative mx-auto overflow-clip",
            // Tablet and mobile look like a device on the backdrop around them.
            viewport !== "desktop" && "rounded-xl border shadow-sm",
          )}
          style={{ width: frameWidth * scale, height: frameHeight * scale }}
        >
          <iframe
            ref={frameRef}
            src={initialSrc}
            title={title}
            loading={loading}
            onLoad={() => setReady((count) => count + 1)}
            className={cn("block border-0", frameClassName)}
            style={frameStyle}
          />
          {overlay?.(scale)}
        </div>
      )}
    </div>
  );
}

/**
 * The frame's size before the container is measured (and on the server), in CSS only: the
 * same width, scale and caps the frame gets once measured, with `initialHeight` standing in
 * for the content's height.
 */
function placeholderSize({
  viewport,
  actualSize,
  initialHeight,
  minHeight,
  maxAspectRatio,
  fitDevice,
}: Pick<PreviewFrameProps, "viewport" | "actualSize" | "maxAspectRatio" | "fitDevice"> & {
  initialHeight: number;
  minHeight: number;
}): CSSProperties {
  if (viewport && viewport !== "desktop") {
    const width = VIEWPORT_WIDTHS[viewport];
    if (fitDevice) {
      // The whole device screen, narrowed to the container and shortened to the window.
      return {
        width: `min(100%, ${width}px)`,
        aspectRatio: `${width} / ${DEVICE_HEIGHTS[viewport]}`,
        maxHeight: `${fitDevice * 100}vh`,
      };
    }
    return { height: Math.max(initialHeight, minHeight) };
  }
  if (actualSize) return { height: Math.max(initialHeight, minHeight) };
  // Desktop renders at least 1280px wide and scales down: the height scales with the
  // container's width up to that width, then stays; maxAspectRatio caps it the same way.
  const width = VIEWPORT_WIDTHS.desktop;
  const height = maxAspectRatio ? Math.min(initialHeight, width / maxAspectRatio) : initialHeight;
  return {
    width: "100%",
    aspectRatio: `${width} / ${height}`,
    maxHeight: Math.max(initialHeight, minHeight),
    minHeight,
  };
}
