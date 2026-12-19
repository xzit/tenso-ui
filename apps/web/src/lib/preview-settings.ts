"use client";

import type { Viewport } from "~/components/preview/preview-frame";
import type { PreviewMode } from "./preview-protocol";
import { storedValue } from "./stored-value";

/**
 * The preview's color mode and width, remembered in localStorage so they carry over
 * from page to page and between tabs. The docs previews and the editors (/themes and
 * /builder share theirs) keep separate settings, so a canvas set to mobile doesn't
 * shrink every docs preview, and the other way round.
 */
export type PreviewScope = "docs" | "editor";

const MODES: readonly PreviewMode[] = ["light", "dark"];
const VIEWPORTS: readonly Viewport[] = ["desktop", "tablet", "mobile"];

/** A stored setting that is one of `allowed`, or null until one is picked. */
function setting<T extends string>(key: string, allowed: readonly T[]) {
  return storedValue<T | null>({
    key,
    parse: (raw) => (allowed.includes(raw as T) ? (raw as T) : null),
    serialize: (value) => value ?? "",
    serverValue: null,
  });
}

const SETTINGS = {
  docs: {
    mode: setting("tenso-ui:docs-preview-mode", MODES),
    viewport: setting("tenso-ui:docs-preview-viewport", VIEWPORTS),
  },
  editor: {
    mode: setting("tenso-ui:editor-preview-mode", MODES),
    viewport: setting("tenso-ui:editor-preview-viewport", VIEWPORTS),
  },
};

/** The remembered preview color mode of a scope, "light" until one is picked. */
export function usePreviewMode(scope: PreviewScope): [PreviewMode, (mode: PreviewMode) => void] {
  const { mode } = SETTINGS[scope];
  return [mode.useValue() ?? "light", mode.set];
}

/**
 * The remembered preview width of a scope, or `fallback` until one is picked (the editors
 * start phones on the mobile width; the docs start on desktop).
 */
export function usePreviewViewport(
  scope: PreviewScope,
  fallback: Viewport = "desktop",
): [Viewport, (viewport: Viewport) => void] {
  const { viewport } = SETTINGS[scope];
  return [viewport.useValue() ?? fallback, viewport.set];
}
