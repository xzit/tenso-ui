"use client";

import { useState } from "react";
import { usePreviewMode, usePreviewViewport } from "~/lib/preview-settings";

/**
 * Canvas settings: the page shown belongs to this editor tab; width and color mode are the
 * remembered editor settings, shared by /themes and /builder but not the docs. Browser only.
 */
export function usePreviewSettings(routes: string[]) {
  const [route, setRoute] = useState(routes[0] ?? "/");
  // Until a width is picked, start phones on mobile, where a scaled desktop page would be hard to read.
  const [phone] = useState(() => matchMedia("(max-width: 47.99rem)").matches);
  const [viewport, setViewport] = usePreviewViewport("editor", phone ? "mobile" : "desktop");
  const [mode, setMode] = usePreviewMode("editor");
  // If the page was removed (here or in another tab), fall back to the first one.
  const activeRoute = routes.includes(route) ? route : (routes[0] ?? "/");
  return { route: activeRoute, setRoute, viewport, setViewport, mode, setMode };
}
