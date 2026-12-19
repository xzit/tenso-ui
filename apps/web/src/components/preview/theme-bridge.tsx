"use client";

import { decodeThemeId, themeFromId } from "@tenso-ui/core";
import { useEffect, useSyncExternalStore } from "react";
import { loadFont } from "~/lib/fonts";
import {
  appearanceFromHash,
  isPreviewMessage,
  PREVIEW_SOURCE,
  postReady,
  type HeightMessage,
  type PreviewAppearance,
} from "~/lib/preview-protocol";

const STYLE_ID = "tenso-theme";
/** Never grow past this, in case a block's height depends on the frame's own height. */
const MAX_HEIGHT = 30000;

function cssBlock(selector: string, tokens: Record<string, string> | undefined) {
  if (!tokens) return "";
  const lines = Object.entries(tokens).map(([name, value]) => `  --${name}: ${value};`);
  return `${selector} {\n${lines.join("\n")}\n}\n`;
}

/** Builds the theme's CSS and waits for its fonts, without touching the page yet. */
async function prepare(theme: string | null): Promise<string> {
  if (!theme) return "";
  const definition = themeFromId(theme);
  const selection = decodeThemeId(theme);
  const fonts = [selection.body, selection.heading].filter((id): id is string => Boolean(id));
  // Keep the current font on screen until the new one can render, so nothing jumps.
  await Promise.all(fonts.map((id) => loadFont(id).catch(() => undefined)));
  // Each selector outranks its token layer counterpart (LIGHT_SELECTOR and DARK_SELECTOR in
  // @tenso-ui/core) by one :root wherever this style sits, so light and dark sections follow too.
  // Like the token layer, it sits in the base layer, so a block's own utilities still win.
  return (
    "@layer base {\n" +
    cssBlock(":root:root, :root .light", definition.light) +
    cssBlock(":root.dark, :root .dark", definition.dark) +
    "}\n"
  );
}

/**
 * Runs inside the /preview route. It applies the theme and color mode from the
 * URL hash and from the parent's messages, and reports the content height so
 * the parent can size the iframe to it.
 */
export function ThemeBridge() {
  useEffect(() => {
    let latest = 0;

    async function apply(appearance: PreviewAppearance) {
      const run = ++latest;
      let css = "";
      try {
        css = await prepare(appearance.theme);
      } catch (error) {
        console.error(error);
      }
      if (run !== latest) return;
      let style = document.getElementById(STYLE_ID);
      if (!style) {
        style = document.createElement("style");
        style.id = STYLE_ID;
        document.head.append(style);
      }
      style.textContent = css;
      document.documentElement.classList.toggle("dark", appearance.mode === "dark");
      document.documentElement.style.colorScheme = appearance.mode;
      delete document.documentElement.dataset.themePending;
    }

    function onMessage(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== window.parent) return;
      if (isPreviewMessage(event.data) && event.data.type === "theme") {
        void apply({ theme: event.data.theme, mode: event.data.mode });
      }
    }

    function onHashChange() {
      void apply(appearanceFromHash(location.hash));
    }

    void apply(appearanceFromHash(location.hash));
    window.addEventListener("message", onMessage);
    window.addEventListener("hashchange", onHashChange);
    postReady();
    // Never leave the page hidden if something above failed.
    const reveal = window.setTimeout(() => delete document.documentElement.dataset.themePending, 3000);

    let observer: ResizeObserver | undefined;
    // The boot script sets this before the first paint; kept here in case it didn't run.
    if (new URLSearchParams(location.search).has("center")) document.documentElement.dataset.previewCenter = "";

    if (window.parent !== window) {
      let last = 0;
      // The content, not the body: with `?center` the body is at least as tall as the frame.
      const measured = document.querySelector("[data-preview-content]") ?? document.body;
      const report = () => {
        const height = Math.min(Math.ceil(measured.getBoundingClientRect().height), MAX_HEIGHT);
        if (height === last) return;
        last = height;
        const message: HeightMessage = { source: PREVIEW_SOURCE, type: "height", height };
        window.parent.postMessage(message, location.origin);
      };
      observer = new ResizeObserver(report);
      observer.observe(measured);
      report();
    }

    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("hashchange", onHashChange);
      window.clearTimeout(reveal);
      observer?.disconnect();
    };
  }, []);

  return null;
}

/**
 * Runs before the first paint: sets dark mode from the hash, centers the content
 * when the URL has `?center`, and hides the page while a theme from the hash is
 * still loading, so neither the default look nor an uncentered layout flashes.
 */
export const themeBootScript = `(()=>{try{const p=new URLSearchParams(location.hash.slice(1)),r=document.documentElement;if(new URLSearchParams(location.search).has("center"))r.dataset.previewCenter="";if(p.get("mode")==="dark"){r.classList.add("dark");r.style.colorScheme="dark"}if(p.get("theme"))r.dataset.themePending=""}catch{}})()`;

const noSubscribe = () => () => {};

/**
 * Renders the boot script only in the server HTML and while React hydrates it. React
 * never runs a script it creates on the client and warns about it, and by then the
 * server copy has already run, so a fresh client render (for example after React
 * recovers from an error above the page) renders nothing.
 */
export function ThemeBootScript() {
  const hydrating = useSyncExternalStore(
    noSubscribe,
    () => false,
    () => true,
  );
  return hydrating ? <script dangerouslySetInnerHTML={{ __html: themeBootScript }} /> : null;
}
