import { decodePreset, DEFAULT_THEME, encodePreset, encodeThemeId, themeFromId } from "@tenso-ui/core";
import registryIds from "../../../../packages/registry/ids.json";
import { PAGE_TEMPLATES } from "./templates";

/**
 * The project /builder edits: one layout (a navbar and a footer every page
 * shares), a few pages, each a route and an ordered list of blocks between
 * them, and one theme for all of them. /themes shares only its theme and
 * shows it on fixed example pages.
 *
 * It is kept in localStorage as codes: a layout code (`tenso create --layout`,
 * `tenso add layout`) and route and page code pairs (`tenso add page`,
 * `tenso create --page`), and synced between tabs with the storage event.
 * Nothing is stored on the server.
 */

export interface ProjectPage {
  route: string;
  /** Registry block names, in page order. The same block may repeat. */
  blocks: string[];
}

/** The navbar and footer every page shares, as registry block names. */
export interface ProjectLayout {
  navbar: string | null;
  footer: string | null;
}

export interface Project {
  /** Catalog theme id. */
  theme: string;
  layout: ProjectLayout;
  /** Pages hold only the blocks between the navbar and the footer. */
  pages: ProjectPage[];
}

/** Block categories that belong to the layout, one block each, never to a page. */
export const LAYOUT_CATEGORIES = ["navbar", "footer"] as const;
export type LayoutSlot = (typeof LAYOUT_CATEGORIES)[number];

export function isLayoutSlot(category: string | undefined): category is LayoutSlot {
  return LAYOUT_CATEGORIES.includes(category as LayoutSlot);
}

/** Looks up a block's category; undefined for a name the site can't show as a block. */
export type CategoryOf = (name: string) => string | undefined;

export const STORAGE_KEY = "tenso-ui:project";
const STORAGE_VERSION = 2;

const idByName: Record<string, number> = registryIds;
const nameById = new Map(Object.entries(idByName).map(([name, id]) => [id, name]));

/** The layout a new project starts with, and the one /themes and the template screenshots show. */
export const DEFAULT_LAYOUT: ProjectLayout = { navbar: "navbar-1", footer: "footer-1" };

/** A page's blocks as they render: the layout's navbar, the page's blocks, then its footer. */
export function withLayout(layout: ProjectLayout, blocks: string[]): string[] {
  return [...(layout.navbar ? [layout.navbar] : []), ...blocks, ...(layout.footer ? [layout.footer] : [])];
}

/** Pages /themes previews a theme on: the page templates in the default layout. Fixed examples, never part of the project. */
export const THEME_EXAMPLE_PAGES: ProjectPage[] = PAGE_TEMPLATES.map(({ route, blocks }) => ({
  route,
  blocks: withLayout(DEFAULT_LAYOUT, blocks),
}));

/** The project /builder starts from: the default layout, one empty home page and the default theme. */
export const DEFAULT_PROJECT: Project = {
  theme: encodeThemeId(DEFAULT_THEME),
  layout: DEFAULT_LAYOUT,
  pages: [{ route: "/", blocks: [] }],
};

const SEGMENT = /^[a-z0-9][a-z0-9_-]*$/;

/** Same rule as the CLI: "/" or static lowercase segments such as /about-us. */
export function routeError(route: string): string | null {
  if (!route.startsWith("/")) return 'Routes start with "/", e.g. /pricing.';
  const segments = route.split("/").filter(Boolean);
  if (route !== "/" && (route.endsWith("/") || route.includes("//"))) return "Remove the extra slash.";
  if (!segments.every((segment) => SEGMENT.test(segment))) {
    return 'Use lowercase letters, numbers, "-" and "_" in each segment.';
  }
  return null;
}

/** Layout code: the navbar and footer as one preset code, or null for an empty layout. */
export function layoutCode(layout: ProjectLayout): string | null {
  return pageCode(withLayout(layout, []));
}

/** Layout of a layout code: its first navbar and its last footer. Other blocks are ignored. */
export function layoutFromCode(code: string, categoryOf: CategoryOf): ProjectLayout {
  return layoutOf(
    blocksFromCode(code, (name) => categoryOf(name) !== undefined),
    categoryOf,
  );
}

/** First navbar and last footer of a list of blocks. */
function layoutOf(blocks: string[], categoryOf: CategoryOf): ProjectLayout {
  return {
    navbar: blocks.find((name) => categoryOf(name) === "navbar") ?? null,
    footer: blocks.findLast((name) => categoryOf(name) === "footer") ?? null,
  };
}

/** A page's blocks without navbars and footers, which belong to the layout. */
function withoutLayoutBlocks(blocks: string[], categoryOf: CategoryOf) {
  return blocks.filter((name) => !isLayoutSlot(categoryOf(name)));
}

/**
 * Projects saved or linked before the layout existed kept the navbar and footer
 * in each page: the first ones found become the layout, and pages lose theirs.
 */
function moveIntoLayout(pages: ProjectPage[], categoryOf: CategoryOf): { layout: ProjectLayout; pages: ProjectPage[] } {
  const all = pages.flatMap((page) => page.blocks);
  return {
    layout: layoutOf(all, categoryOf),
    pages: pages.map((page) => ({ ...page, blocks: withoutLayoutBlocks(page.blocks, categoryOf) })),
  };
}

/** Page code for a list of blocks, or null for an empty page (a code needs one block). */
export function pageCode(blocks: string[]): string | null {
  if (blocks.length === 0) return null;
  return encodePreset(
    blocks.map((name) => {
      const id = idByName[name];
      if (id === undefined) throw new Error(`"${name}" has no registry id.`);
      return id;
    }),
  );
}

/**
 * Blocks of a page code. Ids the site doesn't know are dropped, and `isBlock`
 * filters out names it can't show as blocks.
 */
export function blocksFromCode(code: string, isBlock: (name: string) => boolean): string[] {
  return decodePreset(code)
    .ids.map((id) => nameById.get(id))
    .filter((name): name is string => name !== undefined && isBlock(name));
}

export function isValidTheme(id: string): boolean {
  try {
    themeFromId(id);
    return true;
  } catch {
    return false;
  }
}

interface StoredProject {
  version: number;
  theme: string;
  /** Since version 2. */
  layout?: string | null;
  pages: { route: string; code: string | null }[];
}

export function serializeProject(project: Project): string {
  const stored: StoredProject = {
    version: STORAGE_VERSION,
    theme: project.theme,
    layout: layoutCode(project.layout),
    pages: project.pages.map((page) => ({ route: page.route, code: pageCode(page.blocks) })),
  };
  return JSON.stringify(stored);
}

/** Reads a stored project, dropping anything it can't use. Null if nothing usable. */
export function parseProject(json: string | null, categoryOf: CategoryOf): Project | null {
  if (!json) return null;
  const isBlock = (name: string) => categoryOf(name) !== undefined;
  try {
    const stored = JSON.parse(json) as Partial<StoredProject>;
    if ((stored.version !== 1 && stored.version !== STORAGE_VERSION) || !Array.isArray(stored.pages)) return null;
    const pages: ProjectPage[] = [];
    for (const page of stored.pages) {
      if (typeof page?.route !== "string" || routeError(page.route)) continue;
      if (pages.some((existing) => existing.route === page.route)) continue;
      let blocks: string[] = [];
      try {
        blocks = page.code ? blocksFromCode(page.code, isBlock) : [];
      } catch {
        // An invalid code leaves an empty page rather than losing the route.
      }
      pages.push({ route: page.route, blocks });
    }
    if (pages.length === 0) return null;
    const theme = typeof stored.theme === "string" && isValidTheme(stored.theme) ? stored.theme : DEFAULT_PROJECT.theme;
    if (stored.version === 1) return { theme, ...moveIntoLayout(pages, categoryOf) };
    let layout: ProjectLayout = { navbar: null, footer: null };
    try {
      if (typeof stored.layout === "string") layout = layoutFromCode(stored.layout, categoryOf);
    } catch {
      // An invalid layout code leaves the layout empty.
    }
    return {
      theme,
      layout,
      pages: pages.map((page) => ({ ...page, blocks: withoutLayoutBlocks(page.blocks, categoryOf) })),
    };
  } catch {
    return null;
  }
}

/**
 * "?theme=<id>&layout=<code>&page=/=<code>&page=/pricing=<code>", the CLI's
 * route=code form. An empty layout is written as "layout=", so a link always
 * says which layout it holds.
 */
export function projectSearch(project: Project, { pages }: { pages: boolean }): string {
  const parts = [`theme=${encodeURIComponent(project.theme)}`];
  if (pages) {
    parts.push(`layout=${layoutCode(project.layout) ?? ""}`);
    for (const page of project.pages) {
      const code = pageCode(page.blocks);
      // Routes and codes only use URL-safe characters, so the pair stays readable.
      if (code) parts.push(`page=${page.route}=${code}`);
    }
  }
  return `?${parts.join("&")}`;
}

/**
 * Applies a shared link to a project: its theme, and with `pages` its layout
 * and pages, which replace the project's own. Invalid parts are ignored.
 */
export function projectFromSearch(
  search: string,
  base: Project,
  categoryOf: CategoryOf,
  { pages }: { pages: boolean },
): Project {
  const isBlock = (name: string) => categoryOf(name) !== undefined;
  const params = new URLSearchParams(search);
  let next = base;
  const theme = params.get("theme");
  if (theme && isValidTheme(theme)) next = { ...next, theme };
  if (pages) {
    const linked: ProjectPage[] = [];
    for (const value of params.getAll("page")) {
      const split = value.lastIndexOf("=");
      if (split <= 0) continue;
      const route = value.slice(0, split);
      if (routeError(route) || linked.some((page) => page.route === route)) continue;
      try {
        linked.push({ route, blocks: blocksFromCode(value.slice(split + 1), isBlock) });
      } catch {
        // Skip a pair with an invalid code.
      }
    }
    if (linked.length > 0) {
      const layoutParam = params.get("layout");
      if (layoutParam === null) {
        // A link from before the layout: its pages hold their navbar and footer.
        next = { ...next, ...moveIntoLayout(linked, categoryOf) };
      } else {
        let layout: ProjectLayout = { navbar: null, footer: null };
        try {
          if (layoutParam) layout = layoutFromCode(layoutParam, categoryOf);
        } catch {
          // An invalid layout code leaves the layout empty.
        }
        next = {
          ...next,
          layout,
          pages: linked.map((page) => ({ ...page, blocks: withoutLayoutBlocks(page.blocks, categoryOf) })),
        };
      }
    }
  }
  return next;
}
