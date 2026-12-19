/**
 * Messages between a page that shows previews (/themes, /builder, the docs
 * Preview tab) and the /preview route inside its iframes. Both sides are the
 * same origin, and both check it.
 */

export const PREVIEW_SOURCE = "tenso-ui-preview";

export type PreviewMode = "light" | "dark";

export interface PreviewAppearance {
  /** Theme id from the catalog. Null keeps the token layer's defaults. */
  theme: string | null;
  mode: PreviewMode;
}

/** Parent → iframe: apply a theme and color mode. */
export interface ThemeMessage extends PreviewAppearance {
  source: typeof PREVIEW_SOURCE;
  type: "theme";
}

/** Iframe → parent: the height of the preview's content, in CSS pixels. */
export interface HeightMessage {
  source: typeof PREVIEW_SOURCE;
  type: "height";
  height: number;
}

/**
 * Iframe → parent: the preview now listens for messages. The frame's load event can fire
 * before React attaches its listeners, so the parent sends the theme and blocks again on it.
 */
export interface ReadyMessage {
  source: typeof PREVIEW_SOURCE;
  type: "ready";
}

/** Parent → iframe: the blocks of a /preview/blocks page, in order. */
export interface BlocksMessage {
  source: typeof PREVIEW_SOURCE;
  type: "blocks";
  blocks: string[];
}

/** Iframe → parent: where each block of a /preview/blocks page sits, in CSS pixels of the frame. */
export interface BlockRectsMessage {
  source: typeof PREVIEW_SOURCE;
  type: "block-rects";
  rects: BlockRect[];
}

export interface BlockRect {
  top: number;
  height: number;
}

export type PreviewMessage = ThemeMessage | HeightMessage | BlocksMessage | BlockRectsMessage | ReadyMessage;

/** Occurrence keys for a list that may hold the same block twice: name plus count. */
export function blockKeys(blocks: string[]): string[] {
  const seen = new Map<string, number>();
  return blocks.map((name) => {
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    return `${name}#${count}`;
  });
}

/** Tells the parent frame that this preview listens for messages now. */
export function postReady() {
  if (window.parent === window) return;
  const message: ReadyMessage = { source: PREVIEW_SOURCE, type: "ready" };
  window.parent.postMessage(message, location.origin);
}

export function isPreviewMessage(data: unknown): data is PreviewMessage {
  return typeof data === "object" && data !== null && (data as { source?: unknown }).source === PREVIEW_SOURCE;
}

/** The hash an iframe starts with, so the first paint already has the theme. */
export function appearanceHash({ theme, mode }: PreviewAppearance): string {
  const params = new URLSearchParams();
  if (theme) params.set("theme", theme);
  if (mode === "dark") params.set("mode", "dark");
  const value = params.toString();
  return value ? `#${value}` : "";
}

export function appearanceFromHash(hash: string): PreviewAppearance {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return { theme: params.get("theme"), mode: params.get("mode") === "dark" ? "dark" : "light" };
}
