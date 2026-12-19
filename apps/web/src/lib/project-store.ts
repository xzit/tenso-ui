"use client";

import { useCallback } from "react";
import {
  DEFAULT_PROJECT,
  parseProject,
  projectFromSearch,
  serializeProject,
  STORAGE_KEY,
  type CategoryOf,
  type Project,
} from "./project";
import { storedValue } from "./stored-value";

let categoryOf: CategoryOf = () => undefined;

const project = storedValue<Project>({
  key: STORAGE_KEY,
  parse: (raw) => parseProject(raw, categoryOf) ?? DEFAULT_PROJECT,
  serialize: serializeProject,
  serverValue: DEFAULT_PROJECT,
});

/** The URL this tab last wrote, so a reload doesn't treat it as a shared link. */
const OWN_URL_KEY = "tenso-ui:own-url";

function urlKey() {
  return `${location.pathname}${location.search}`;
}

/**
 * Mirrors the project in the address bar, so the URL is always a link to it.
 */
export function replaceUrl(path: string) {
  history.replaceState(history.state, "", path);
  try {
    sessionStorage.setItem(OWN_URL_KEY, urlKey());
  } catch {
    // Without sessionStorage a reload re-applies the URL, which holds the same project.
  }
}

/**
 * Loads the project, applying a shared link from the current URL. A URL this
 * tab wrote itself is not applied again on reload, because another tab may
 * have changed the project since. Call it in the browser only, before the
 * first render that reads the project.
 */
export function initProject(options: { blocks: { name: string; category: string }[]; pagesFromUrl: boolean }) {
  const categories = new Map(options.blocks.map((block) => [block.name, block.category]));
  categoryOf = (name) => categories.get(name);
  // Parse again now that blocks are known: a read before this one dropped every block.
  project.reload();
  const current = project.get();
  if (!location.search) return;
  let own: string | null = null;
  try {
    own = sessionStorage.getItem(OWN_URL_KEY);
  } catch {
    own = null;
  }
  if (own === urlKey()) return;
  const linked = projectFromSearch(location.search, current, categoryOf, { pages: options.pagesFromUrl });
  if (linked !== current) project.set(linked);
}

/** The shared project, live across components and tabs. */
export function useProject(): [Project, (update: (project: Project) => Project) => void] {
  const value = project.useValue();
  const update = useCallback((change: (current: Project) => Project) => project.set(change(project.get())), []);
  return [value, update];
}
