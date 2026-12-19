/**
 * Loads catalog fonts on demand from the files that scripts/sync-fonts.mjs
 * copies into public/fonts. Nothing is imported up front: a font is fetched
 * the first time a preview or a picker needs it, and the browser cache serves
 * it to every other same-origin document after that.
 */

export interface FontFile {
  /** CSS family that the theme tokens use, e.g. "Inter Variable". */
  family: string;
  /** font-weight descriptor, a range like "100 900" for variable fonts. */
  weight: string;
  /** Public URL of the woff2 file. */
  file: string;
}

export type FontManifest = Record<string, FontFile>;

let manifest: Promise<FontManifest> | undefined;

export function fontManifest(): Promise<FontManifest> {
  manifest ??= fetch("/fonts/manifest.json").then((response) => {
    if (!response.ok) throw new Error(`Font manifest request failed with ${response.status}.`);
    return response.json() as Promise<FontManifest>;
  });
  return manifest;
}

const loading = new WeakMap<Document, Map<string, Promise<void>>>();

/**
 * Registers a catalog font in a document and resolves once it can render.
 * Each document (the site or a preview iframe) has its own font set, so the
 * cache is per document.
 */
export function loadFont(id: string, doc: Document = document): Promise<void> {
  let perDoc = loading.get(doc);
  if (!perDoc) {
    perDoc = new Map();
    loading.set(doc, perDoc);
  }
  let promise = perDoc.get(id);
  if (!promise) {
    promise = fontManifest().then(async (fonts) => {
      const font = fonts[id];
      if (!font) throw new Error(`Font "${id}" is not in public/fonts/manifest.json.`);
      const view = doc.defaultView ?? window;
      const face = new view.FontFace(font.family, `url(${font.file}) format("woff2")`, {
        weight: font.weight,
        style: "normal",
        display: "swap",
      });
      doc.fonts.add(face);
      await face.load();
    });
    // A failed load can be retried later, e.g. after a network hiccup.
    promise.catch(() => perDoc.delete(id));
    perDoc.set(id, promise);
  }
  return promise;
}
