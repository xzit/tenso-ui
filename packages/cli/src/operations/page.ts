import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  decodePreset,
  jsxElementLines,
  type App,
  type RegistryExample,
  type RegistryIndexEntry,
  type RegistryItem,
  type TensoConfig,
} from "@tenso-ui/core";
import { aliasToFsPath, loadConfig } from "../config.js";
import { hasProAccess } from "../auth.js";
import { detectApp } from "../commands/init.js";
import { fetchRegistryIds, fetchRegistryIndex, proLockedMessage } from "../registry-client.js";
import { tensoCommand } from "../invocation.js";
import { withInstalledThemeScript } from "./theme-script.js";
import {
  installPlanDependencies,
  planAdd,
  writePlan,
  type AddPlan,
  type NpmInstallResult,
  type WrittenItem,
} from "./add.js";

/** A block of a preset, in page order. */
export interface PresetBlock {
  id: number;
  name: string;
  title?: string;
  category?: string;
  pro: boolean;
}

export interface ResolvedPreset {
  code: string;
  version: number;
  blocks: PresetBlock[];
  /** Ids that are no longer in the registry. `name` is known when ids.json still lists it. */
  retired: { id: number; name?: string }[];
  /** Primitives or utilities in the code: a page is made of blocks, so they are ignored. */
}

/**
 * Decodes a preset code and looks its ids up in the registry index, keeping
 * page order (a block can appear twice).
 */
export async function resolvePreset(code: string, config: TensoConfig): Promise<ResolvedPreset> {
  const { version, ids } = decodePreset(code);
  const index = await fetchRegistryIndex(config);
  const byId = new Map<number, RegistryIndexEntry>();
  for (const entry of index) if (entry.id !== undefined) byId.set(entry.id, entry);

  const blocks: PresetBlock[] = [];
  const retired: ResolvedPreset["retired"] = [];
  for (const id of ids) {
    const entry = byId.get(id);
    if (!entry) retired.push({ id });
    else blocks.push({ id, name: entry.name, title: entry.title, category: entry.category, pro: entry.pro });
  }

  if (retired.length > 0) {
    const all = await fetchRegistryIds(config);
    const nameById = new Map(Object.entries(all).map(([name, id]) => [id, name]));
    for (const entry of retired) entry.name = nameById.get(entry.id);
  }
  return { code: code.trim(), version, blocks, retired };
}

/** Human-readable line for a retired id. */
export function describeRetired(entry: { id: number; name?: string }) {
  return entry.name
    ? `${entry.name} (#${entry.id}) is no longer in the registry`
    : `block #${entry.id} doesn't exist in this registry`;
}

/**
 * Resolves a layout code: the navbar and footer every page shares. It holds
 * at most one navbar and one footer, and nothing else.
 */
export async function resolveLayout(code: string, config: TensoConfig): Promise<ResolvedPreset> {
  const preset = await resolvePreset(code, config);
  const other = preset.blocks.find((block) => block.category !== "navbar" && block.category !== "footer");
  if (other) {
    throw new Error(
      `Layout "${code}" holds ${other.name}, but a layout only takes a navbar and a footer. Put it in the page instead.`,
    );
  }
  for (const category of ["navbar", "footer"]) {
    if (preset.blocks.filter((block) => block.category === category).length > 1) {
      throw new Error(`Layout "${code}" holds more than one ${category}. A layout takes one navbar and one footer.`);
    }
  }
  if (preset.blocks.length === 0) throw new Error(`Layout "${code}" has no navbar or footer this registry knows.`);
  // Navbar first, footer last, whatever order the code lists them in.
  preset.blocks.sort((a, b) => (a.category === "footer" ? 1 : 0) - (b.category === "footer" ? 1 : 0));
  return preset;
}

const SEGMENT = /^[a-z0-9][a-z0-9_-]*$/;

/**
 * Checks a page route such as "/" or "/pricing" and returns its segments.
 * Only static segments: a preset fills one fixed page.
 */
export function routeSegments(route: string): string[] {
  if (!route.startsWith("/")) throw new Error(`Routes start with "/", e.g. /pricing (got "${route}").`);
  const segments = route.split("/").filter(Boolean);
  for (const segment of segments) {
    if (!SEGMENT.test(segment)) {
      throw new Error(
        `"${route}" isn't a supported route: use lowercase letters, numbers, "-" and "_" in each segment, starting with a letter or number, e.g. /about-us. Dynamic segments aren't supported.`,
      );
    }
  }
  return segments;
}

function pascal(words: string) {
  return words
    .split(/[-_/]+/)
    .filter(Boolean)
    .map((word) => word[0]!.toUpperCase() + word.slice(1))
    .join("");
}

/** "/" → "HomePage", "/about-us" → "AboutUsPage", "/404" → "Page404". */
export function pageComponentName(segments: string[]) {
  if (segments.length === 0) return "HomePage";
  const name = pascal(segments.join("-"));
  // An identifier can't start with a digit, so "404Page" would not parse.
  return /^\d/.test(name) ? `Page${name}` : `${name}Page`;
}

function pageTitle(segments: string[]) {
  const last = segments.at(-1);
  return last
    ? last
        .split(/[-_]+/)
        .map((word) => word[0]!.toUpperCase() + word.slice(1))
        .join(" ")
    : "Home";
}

/** "hero-1" → "Hero1", the export name every registry block uses. */
export function blockExportName(name: string) {
  return pascal(name);
}

/**
 * Splits page blocks into what goes before <main> (leading navbars), inside
 * it, and after it (trailing footers).
 */
function splitBlocks(names: string[], categoryOf: (name: string) => string | undefined) {
  let start = 0;
  while (start < names.length && categoryOf(names[start]!) === "navbar") start++;
  let end = names.length;
  while (end > start && categoryOf(names[end - 1]!) === "footer") end--;
  return { header: names.slice(0, start), main: names.slice(start, end), footer: names.slice(end) };
}

interface PageSections {
  header: string[];
  main: string[];
  footer: string[];
}

interface AdapterInput {
  cwd: string;
  config: TensoConfig;
  segments: string[];
  route: string;
  /** Blocks of the page itself; inside a layout, navbar and footer are already moved out. */
  page: PageSections;
  /** Whether the page renders inside the shared layout file. */
  inLayout: boolean;
  /** React blocks that need client-side JavaScript (Astro hydrates them). */
  interactive: Set<string>;
  /** Example props per block, written out in the page; empty for bare blocks. */
  examples: Map<string, RegistryExample>;
}

interface LayoutInput {
  cwd: string;
  config: TensoConfig;
  /** Navbar before <main>, footer after it. */
  blocks: { header: string[]; footer: string[] };
  interactive: Set<string>;
  examples: Map<string, RegistryExample>;
}

export interface PageFile {
  kind: "page" | "layout";
  /** Absolute path. */
  path: string;
  content: string;
}

interface AdapterOutput {
  page: PageFile;
  /** Lines the user should add by hand (tenso never edits their router). */
  hints: string[];
  /** Other files that answer the same route and would clash with this one. */
  conflicts: string[];
}

interface Adapter {
  /** Where the shared layout lives, so a page can tell whether it renders inside one. */
  layoutPath(cwd: string, config: TensoConfig): string;
  build(input: AdapterInput): AdapterOutput;
  buildLayout(input: LayoutInput): string;
  /** What the user does by hand so pages render inside a new layout. */
  layoutHints(cwd: string, config: TensoConfig): string[];
  /** Folder that holds the pages, and which files in it are pages. */
  pages(cwd: string, config: TensoConfig): { dir: string; match: RegExp };
}

function importLines(names: string[], config: TensoConfig) {
  return [...new Set(names)]
    .sort()
    .map((name) =>
      config.ui === "astro"
        ? `import ${blockExportName(name)} from "${config.aliases.blocks}/${name}.astro";`
        : `import { ${blockExportName(name)} } from "${config.aliases.blocks}/${name}";`,
    );
}

/** The blocks as JSX elements, each with its example props when there are any. */
function jsx(
  names: string[],
  indent: string,
  examples: Map<string, RegistryExample>,
  directives: (name: string) => string[] = () => [],
) {
  return names.flatMap((name) =>
    jsxElementLines(blockExportName(name), examples.get(name), { indent, directives: directives(name) }),
  );
}

/** Body of a React page: a fragment with the blocks, and <main> when there is no layout. */
function reactPageBody(page: PageSections, withMain: boolean, examples: Map<string, RegistryExample>) {
  if (!withMain)
    return ["    <>", ...jsx([...page.header, ...page.main, ...page.footer], "      ", examples), "    </>"];
  return [
    "    <>",
    ...jsx(page.header, "      ", examples),
    "      <main>",
    ...jsx(page.main, "        ", examples),
    "      </main>",
    ...jsx(page.footer, "      ", examples),
    "    </>",
  ];
}

/**
 * A React page module. `beforeComponent` goes between the imports and the component, e.g. a route's meta export.
 * `exported: false` leaves the component unexported, for routers that read the route from another export.
 */
function reactPage(
  input: AdapterInput,
  extraImports: string[] = [],
  beforeComponent: string[] = [],
  opts: { exported?: boolean } = {},
) {
  const { page, config, segments, inLayout, examples } = input;
  const imports = [...extraImports, ...importLines([...page.header, ...page.main, ...page.footer], config)];
  return [
    ...imports,
    ...(imports.length > 0 ? [""] : []),
    ...(beforeComponent.length > 0 ? [...beforeComponent, ""] : []),
    `${opts.exported === false ? "" : "export default "}function ${pageComponentName(segments)}() {`,
    "  return (",
    ...reactPageBody(page, !inLayout, examples),
    "  );",
    "}",
    "",
  ].join("\n");
}

function reactLayout(
  blocks: { header: string[]; footer: string[] },
  config: TensoConfig,
  examples: Map<string, RegistryExample>,
  opts: { head: string[]; signature: string; children: string; beforeComponent?: string[]; exported?: boolean },
) {
  const imports = [...opts.head, ...importLines([...blocks.header, ...blocks.footer], config)];
  return [
    ...imports,
    "",
    ...(opts.beforeComponent ? [...opts.beforeComponent, ""] : []),
    `${opts.exported === false ? "" : "export default "}function SiteLayout(${opts.signature}) {`,
    "  return (",
    "    <>",
    ...jsx(blocks.header, "      ", examples),
    `      <main>${opts.children}</main>`,
    ...jsx(blocks.footer, "      ", examples),
    "    </>",
    "  );",
    "}",
    "",
  ].join("\n");
}

function nextAppDir(cwd: string) {
  return existsSync(path.join(cwd, "src/app")) ? "src/app" : "app";
}

/** Layout for apps whose layout wraps `children`: Next.js and single-page apps. */
function childrenLayout(input: LayoutInput) {
  return reactLayout(input.blocks, input.config, input.examples, {
    head: [`import type { ReactNode } from "react";`],
    signature: "{ children }: { children: ReactNode }",
    children: "{children}",
  });
}

const nextAdapter: Adapter = {
  layoutPath: (cwd) => path.join(cwd, nextAppDir(cwd), "(site)/layout.tsx"),
  build(input) {
    const appDir = nextAppDir(input.cwd);
    const routeDir = input.segments.join("/");
    const grouped = path.join(input.cwd, appDir, "(site)", routeDir, "page.tsx");
    const plain = path.join(input.cwd, appDir, routeDir, "page.tsx");
    const pagePath = input.inLayout ? grouped : plain;
    const other = input.inLayout ? plain : grouped;
    return {
      page: { kind: "page", path: pagePath, content: reactPage(input) },
      hints: [],
      conflicts: existsSync(other) ? [other] : [],
    };
  },
  buildLayout: childrenLayout,
  layoutHints: (cwd) => [
    `Pages added from now on go in ${nextAppDir(cwd)}/(site)/, a route group, so their URLs don't change.`,
  ],
  pages: (cwd) => ({ dir: path.join(cwd, nextAppDir(cwd)), match: /(^|\/)page\.[jt]sx$/ }),
};

function reactRouterAppDir(cwd: string) {
  for (const dir of ["app", "src"]) {
    if (existsSync(path.join(cwd, dir, "routes.ts"))) return dir;
  }
  return "app";
}

/** The import routes.ts needs for the lines in the hints; the starter only imports index. */
const REACT_ROUTER_ROUTES_IMPORT = `  import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";`;

/** route() line for app/routes.ts, relative to the app directory. */
function reactRouterRouteLine(segments: string[]) {
  const file = `routes/${segments.join("/") || "home"}.tsx`;
  return segments.length === 0 ? `index("${file}")` : `route("${segments.join("/")}", "${file}")`;
}

const reactRouterAdapter: Adapter = {
  layoutPath: (cwd) => path.join(cwd, reactRouterAppDir(cwd), "layouts/site-layout.tsx"),
  build(input) {
    const appDir = reactRouterAppDir(input.cwd);
    const line = reactRouterRouteLine(input.segments);
    const routes = path.join(appDir, "routes.ts");
    return {
      page: {
        kind: "page",
        path: path.join(input.cwd, appDir, "routes", `${input.segments.join("/") || "home"}.tsx`),
        // The route module sets its own <title>, as the starter's home route does: root.tsx renders <Meta />.
        content: reactPage(
          input,
          [],
          ["export function meta() {", `  return [{ title: ${JSON.stringify(pageTitle(input.segments))} }];`, "}"],
        ),
      },
      hints: input.inLayout
        ? [
            `Add the route to ${routes}, inside the layout:`,
            REACT_ROUTER_ROUTES_IMPORT,
            `  layout("layouts/site-layout.tsx", [`,
            `    ${line},`,
            `  ]),`,
          ]
        : [`Add the route to ${routes}:`, REACT_ROUTER_ROUTES_IMPORT, `  ${line},`],
      conflicts: [],
    };
  },
  buildLayout: (input) =>
    reactLayout(input.blocks, input.config, input.examples, {
      head: [`import { Outlet } from "react-router";`],
      signature: "",
      children: "<Outlet />",
    }),
  layoutHints: (cwd) => [
    `Wrap the routes in ${path.join(reactRouterAppDir(cwd), "routes.ts")} that use the layout:`,
    REACT_ROUTER_ROUTES_IMPORT,
    `  layout("layouts/site-layout.tsx", [`,
    `    index("routes/home.tsx"),`,
    `  ]),`,
  ],
  pages: (cwd) => ({ dir: path.join(cwd, reactRouterAppDir(cwd), "routes"), match: /\.[jt]sx$/ }),
};

/** Base folder of a single-page app's source: the parent of the components folder. */
function spaSourceDir(cwd: string, config: TensoConfig) {
  return path.dirname(aliasToFsPath(config.aliases.components, cwd)) || ".";
}

/** Import path for a file under the source folder, through the project's alias when there is one. */
function spaImport(config: TensoConfig, relative: string) {
  const { components } = config.aliases;
  return components.endsWith("/components")
    ? `${components.slice(0, -"components".length)}${relative}`
    : `./${relative}`;
}

const spaAdapter: Adapter = {
  layoutPath: (cwd, config) => path.join(cwd, aliasToFsPath(config.aliases.components, cwd), "site-layout.tsx"),
  build(input) {
    const file = input.segments.join("/") || "home";
    const name = pageComponentName(input.segments);
    const pageImport = spaImport(input.config, `pages/${file}`);
    const usage = input.inLayout ? `<SiteLayout><${name} /></SiteLayout>` : `<${name} />`;
    return {
      page: {
        kind: "page",
        path: path.join(input.cwd, spaSourceDir(input.cwd, input.config), "pages", `${file}.tsx`),
        content: reactPage(input),
      },
      hints: [
        `A single-page app has no router, so render the page where you want it, e.g. in App.tsx:`,
        `  import ${name} from "${pageImport}";`,
        ...(input.inLayout ? [`  import SiteLayout from "${spaImport(input.config, "components/site-layout")}";`] : []),
        `  ${usage}`,
      ],
      conflicts: [],
    };
  },
  buildLayout: childrenLayout,
  layoutHints: (_cwd, config) => [
    `Wrap your pages in it, e.g. in App.tsx:`,
    `  import SiteLayout from "${spaImport(config, "components/site-layout")}";`,
    `  <SiteLayout><HomePage /></SiteLayout>`,
  ],
  pages: (cwd, config) => ({ dir: path.join(cwd, spaSourceDir(cwd, config), "pages"), match: /\.[jt]sx$/ }),
};

function relativeImport(fromFile: string, toFile: string) {
  const relative = path.relative(path.dirname(fromFile), toFile).split(path.sep).join("/");
  return relative.startsWith(".") ? relative : `./${relative}`;
}

function astroHead(title: string) {
  return [
    "  <head>",
    `    <meta charset="utf-8" />`,
    `    <meta name="viewport" content="width=device-width, initial-scale=1" />`,
    `    <title>${title}</title>`,
    "  </head>",
  ];
}

const astroAdapter: Adapter = {
  layoutPath: (cwd) => path.join(cwd, "src/layouts/SiteLayout.astro"),
  build(input) {
    const { cwd, config, segments, page, inLayout, interactive, examples } = input;
    const pagePath = path.join(cwd, "src/pages", `${segments.join("/") || "index"}.astro`);
    const hydrate = (name: string) => (interactive.has(name) ? ["client:load"] : []);
    const title = pageTitle(segments);
    const all = [...page.header, ...page.main, ...page.footer];
    const content = inLayout
      ? [
          "---",
          `import SiteLayout from "${relativeImport(pagePath, this.layoutPath(cwd, config))}";`,
          ...importLines(all, config),
          "---",
          "",
          `<SiteLayout title="${title}">`,
          ...jsx(all, "  ", examples, hydrate),
          "</SiteLayout>",
          "",
        ]
      : [
          "---",
          `import "${relativeImport(pagePath, path.join(cwd, config.tailwind.css))}";`,
          ...importLines(all, config),
          "---",
          "",
          `<html lang="en">`,
          ...astroHead(title),
          "  <body>",
          ...jsx(page.header, "    ", examples, hydrate),
          "    <main>",
          ...jsx(page.main, "      ", examples, hydrate),
          "    </main>",
          ...jsx(page.footer, "    ", examples, hydrate),
          "  </body>",
          "</html>",
          "",
        ];
    const source = content.join("\n");
    return {
      page: {
        kind: "page",
        path: pagePath,
        content: inLayout ? source : withInstalledThemeScript(source, cwd, config),
      },
      hints: [],
      conflicts: [],
    };
  },
  buildLayout(input) {
    const { cwd, config, blocks, interactive, examples } = input;
    const layoutPath = this.layoutPath(cwd, config);
    const hydrate = (name: string) => (interactive.has(name) ? ["client:load"] : []);
    const source = [
      "---",
      `import "${relativeImport(layoutPath, path.join(cwd, config.tailwind.css))}";`,
      ...importLines([...blocks.header, ...blocks.footer], config),
      "",
      "interface Props {",
      "  title?: string;",
      "}",
      "",
      `const { title = "My site" } = Astro.props;`,
      "---",
      "",
      `<html lang="en">`,
      ...astroHead("{title}"),
      "  <body>",
      ...jsx(blocks.header, "    ", examples, hydrate),
      "    <main>",
      "      <slot />",
      "    </main>",
      ...jsx(blocks.footer, "    ", examples, hydrate),
      "  </body>",
      "</html>",
      "",
    ].join("\n");
    return withInstalledThemeScript(source, cwd, config);
  },
  layoutHints: () => [],
  pages: (cwd) => ({ dir: path.join(cwd, "src/pages"), match: /\.astro$/ }),
};

/** TanStack Router's file routes folder: the router plugin's default, which both TanStack Router and Start use. */
const TANSTACK_ROUTES = "src/routes";
/** The pathless layout route: its folder groups the pages inside the layout without adding to their URL. */
const TANSTACK_LAYOUT = "_site";

/**
 * Route file and route id for a page, inside the layout or not: "pricing/index.tsx" and "/pricing/", or
 * "_site/pricing/index.tsx" and "/_site/pricing/". Always an index route: shop.tsx would be the parent of
 * shop/product.tsx, and a parent without an <Outlet /> shows itself at /shop/product.
 */
function tanstackRoute(segments: string[], inLayout: boolean) {
  const parts = [...(inLayout ? [TANSTACK_LAYOUT] : []), ...segments];
  return { file: [...parts, "index.tsx"].join("/"), id: `/${parts.map((part) => `${part}/`).join("")}` };
}

/**
 * The shop.tsx form of a route, when it holds a page: a component with no <Outlet />. Without a component, or with
 * an <Outlet />, the file is a parent that renders the routes of its folder, and is fine next to them.
 */
function tanstackFlatPage(routes: string, segments: string[], inLayout: boolean) {
  if (segments.length === 0) return null;
  const file = path.join(routes, ...(inLayout ? [TANSTACK_LAYOUT] : []), ...segments) + ".tsx";
  if (!existsSync(file)) return null;
  const source = readFileSync(file, "utf-8");
  return /\bcomponent\b/.test(source) && !/\bOutlet\b/.test(source) ? file : null;
}

const tanstackAdapter: Adapter = {
  layoutPath: (cwd) => path.join(cwd, TANSTACK_ROUTES, `${TANSTACK_LAYOUT}.tsx`),
  build(input) {
    const routes = path.join(input.cwd, TANSTACK_ROUTES);
    if (!existsSync(routes)) {
      throw new Error(
        `${TANSTACK_ROUTES} doesn't exist. tenso writes TanStack routes there, the router plugin's default folder.`,
      );
    }
    const route = tanstackRoute(input.segments, input.inLayout);
    const other = tanstackRoute(input.segments, !input.inLayout);
    const otherPath = path.join(routes, other.file);
    const conflicts = [
      existsSync(otherPath) ? otherPath : null,
      tanstackFlatPage(routes, input.segments, input.inLayout),
      tanstackFlatPage(routes, input.segments, !input.inLayout),
    ].filter((file) => file !== null);
    // Only a hint: the component may render its <Outlet /> in another file.
    const parents = input.segments
      .map((_, i) => tanstackFlatPage(routes, input.segments.slice(0, i), input.inLayout))
      .filter((file) => file !== null)
      .map((file) => path.relative(input.cwd, file));
    return {
      page: {
        kind: "page",
        path: path.join(routes, route.file),
        // The route reads the component from Route, so the component stays unexported: the router plugin
        // code-splits a route file's component and warns about other exports.
        content: reactPage(
          input,
          [`import { createFileRoute } from "@tanstack/react-router";`],
          [
            `export const Route = createFileRoute(${JSON.stringify(route.id)})({`,
            `  head: () => ({ meta: [{ title: ${JSON.stringify(pageTitle(input.segments))} }] }),`,
            `  component: ${pageComponentName(input.segments)},`,
            "});",
          ],
          { exported: false },
        ),
      },
      hints: [
        `The router plugin adds the route to src/routeTree.gen.ts the next time dev or build runs.`,
        ...parents.map(
          (file) =>
            `${file} has no <Outlet />, so it would show instead of ${input.route}. Move it to ${file.replace(/\.tsx$/, "/index.tsx")}.`,
        ),
      ],
      conflicts,
    };
  },
  buildLayout: (input) =>
    reactLayout(input.blocks, input.config, input.examples, {
      head: [`import { Outlet, createFileRoute } from "@tanstack/react-router";`],
      beforeComponent: [`export const Route = createFileRoute("/${TANSTACK_LAYOUT}")({ component: SiteLayout });`],
      signature: "",
      children: "<Outlet />",
      exported: false,
    }),
  layoutHints: () => [
    `Pages added from now on go in ${TANSTACK_ROUTES}/${TANSTACK_LAYOUT}/, a pathless layout route, so their URLs don't change.`,
  ],
  pages: (cwd) => ({ dir: path.join(cwd, TANSTACK_ROUTES), match: /\.[jt]sx$/ }),
};

const ADAPTERS: Record<App, Adapter> = {
  tanstack: tanstackAdapter,
  next: nextAdapter,
  "react-router": reactRouterAdapter,
  astro: astroAdapter,
  spa: spaAdapter,
};

/** Names of items whose code, or whose dependencies' code, needs the browser ("use client"). */
function interactiveItems(items: RegistryItem[]) {
  const byName = new Map(items.map((item) => [item.name, item]));
  const memo = new Map<string, boolean>();
  const visit = (name: string, seen: Set<string>): boolean => {
    if (memo.has(name)) return memo.get(name)!;
    const item = byName.get(name);
    if (!item || seen.has(name)) return false;
    seen.add(name);
    const result =
      item.files.some((file) => /^\s*["']use client["']/.test(file.content)) ||
      item.registryDependencies.some((dep) => visit(dep, seen));
    memo.set(name, result);
    return result;
  };
  return new Set(items.map((item) => item.name).filter((name) => visit(name, new Set())));
}

export interface PageOptions {
  /** Replace the page file if it exists. Blocks and primitives already in the project are always kept. */
  overwrite?: boolean;
  /** Plan for a dry run: what would stop the page goes in `blocked` instead of being thrown. */
  dryRun?: boolean;
  /**
   * Write each block's example content as props in the page, so it is edited
   * there. Defaults to true; false leaves bare `<Block />` tags that show the
   * same sample content from the block's defaults.
   */
  content?: boolean;
}

export interface PlannedFile extends PageFile {
  /** "create" a new file, "overwrite" an existing one, "keep" an existing one untouched. */
  action: "create" | "overwrite" | "keep";
}

export interface PagePlan {
  route: string;
  app: App;
  cwd: string;
  preset: ResolvedPreset;
  /** Whether the page renders inside the shared layout, which it does whenever the layout file exists. */
  layout: boolean;
  /** Plan for the free blocks and their dependencies; null when there is nothing to install. */
  add: AddPlan | null;
  /** Pro blocks without a license, and other items that couldn't be read. Left out of the page. */
  locked: { name: string; message: string }[];
  files: PlannedFile[];
  /** Navbars and footers of the page code left out of the page, because the layout has its own. */
  inLayout: string[];
  hints: string[];
  /** Why the page can't be written as asked (an existing page or route), in a dry run; null when it can. */
  blocked: string | null;
}

/** Locks Pro blocks without a license and plans the install of the rest, writing nothing. */
async function planBlocks(blocks: PresetBlock[], cwd: string) {
  const pro = hasProAccess();
  const locked: { name: string; message: string }[] = [];
  const proNames = new Set<string>();
  const wanted: string[] = [];
  for (const block of blocks) {
    if (wanted.includes(block.name) || locked.some((entry) => entry.name === block.name)) continue;
    if (block.pro && !pro) {
      locked.push({ name: block.name, message: proLockedMessage(block.name) });
      continue;
    }
    if (block.pro) proNames.add(block.name);
    wanted.push(block.name);
  }
  const add = wanted.length > 0 ? await planAdd(wanted, cwd, { pro: proNames }) : null;
  if (add) locked.push(...add.locked);
  const items = add?.items ?? [];
  return {
    add,
    locked,
    installed: new Set(items.map((item) => item.name)),
    interactive: interactiveItems(items),
    examples: (content: boolean | undefined) =>
      new Map(
        content === false ? [] : items.flatMap((item) => (item.example ? [[item.name, item.example] as const] : [])),
      ),
  };
}

function plannedFile(file: PageFile, overwrite: boolean | undefined): PlannedFile {
  const exists = existsSync(file.path);
  return { ...file, action: !exists ? "create" : overwrite ? "overwrite" : "keep" };
}

/**
 * Works out everything `tenso add page` will do, writing nothing: which
 * blocks get installed, which Pro blocks are locked, and the page file with
 * its content. The page renders inside the shared layout when the layout file
 * exists (`tenso add layout` writes it), and holds its own navbar and footer
 * when it doesn't.
 */
export async function planPage(route: string, code: string, cwd: string, opts: PageOptions = {}): Promise<PagePlan> {
  const segments = routeSegments(route);
  const config = loadConfig(cwd);
  const app = config.app ?? detectApp(cwd);
  const adapter = ADAPTERS[app];
  const preset = await resolvePreset(code, config);
  if (preset.blocks.length === 0) {
    throw new Error(`Preset "${code}" has no block this registry knows, so there is no page to write.`);
  }

  const category = new Map(preset.blocks.map((block) => [block.name, block.category]));
  const categoryOf = (name: string) => category.get(name);
  const useLayout = existsSync(adapter.layoutPath(cwd, config));
  // Inside a layout the page leaves out its own leading navbars and trailing
  // footers, and doesn't install them: the layout already has its own.
  const presetSections = splitBlocks(
    preset.blocks.map((block) => block.name),
    categoryOf,
  );
  const inLayout = useLayout ? [...presetSections.header, ...presetSections.footer] : [];
  const pageBlocks = useLayout
    ? preset.blocks.slice(presetSections.header.length, preset.blocks.length - presetSections.footer.length)
    : preset.blocks;
  if (pageBlocks.length === 0) {
    throw new Error(
      `Preset "${code}" only holds a navbar and a footer, and the layout already has its own. To replace them, run "${tensoCommand(`add layout ${code} --overwrite`)}".`,
    );
  }

  const { add, locked, installed, interactive, examples } = await planBlocks(pageBlocks, cwd);
  const pageNames = pageBlocks.map((block) => block.name).filter((name) => installed.has(name));
  if (pageNames.length === 0) {
    throw new Error(`None of the blocks in "${code}" can be installed, so there is no page to write.`);
  }
  const page = useLayout ? { header: [], main: pageNames, footer: [] } : splitBlocks(pageNames, categoryOf);

  const output = adapter.build({
    cwd,
    config,
    segments,
    route: `/${segments.join("/")}`,
    page,
    inLayout: useLayout,
    interactive,
    examples: examples(opts.content),
  });
  // Stop before anything is installed: a kept page would leave its blocks unused. A dry run reports it instead.
  let blocked: string | null = null;
  if (output.conflicts.length > 0) {
    const where = output.conflicts.map((file) => path.relative(cwd, file)).join(", ");
    blocked = `${where} already answers ${route}. Move or delete it first.`;
  } else if (!opts.overwrite && existsSync(output.page.path)) {
    blocked = `${path.relative(cwd, output.page.path)} already exists. Replace it with --overwrite, or pick another route.`;
  }
  if (blocked && !opts.dryRun) throw new Error(blocked);

  // Pages that hold their own navbar or footer are the ones a shared layout would spare.
  const noLayoutHint =
    !useLayout && page.header.length + page.footer.length > 0
      ? [
          `No shared layout in this project, so the page holds its own navbar and footer. To share them, run "${tensoCommand("add layout <code>")}" before adding pages.`,
        ]
      : [];
  return {
    route: `/${segments.join("/")}`,
    app,
    cwd,
    preset,
    layout: useLayout,
    add,
    locked,
    files: [plannedFile(output.page, opts.overwrite)],
    inLayout,
    hints: [...output.hints, ...noLayoutHint, ...(add?.hints ?? [])],
    blocked,
  };
}

export interface PageResult {
  plan: PagePlan;
  items: WrittenItem[];
  npm: NpmInstallResult;
  /** Absolute paths. */
  writtenFiles: string[];
}

/** Writes planned files, skipping the ones marked "keep". */
function writeFiles(files: PlannedFile[]) {
  const writtenFiles: string[] = [];
  for (const file of files) {
    if (file.action === "keep") continue;
    mkdirSync(path.dirname(file.path), { recursive: true });
    writeFileSync(file.path, file.content, "utf-8");
    writtenFiles.push(file.path);
  }
  return { writtenFiles };
}

const NO_INSTALL: NpmInstallResult = { required: [], installed: [], alreadyInstalled: [], skipped: false };

/** Plans, installs the blocks and writes the page, printing nothing. */
export async function runPage(
  route: string,
  code: string,
  cwd: string,
  opts: PageOptions & { skipInstall?: boolean; quiet?: boolean } = {},
): Promise<PageResult> {
  return applyPage(await planPage(route, code, cwd, opts), opts);
}

/** Installs the blocks and writes the page of a plan from `planPage`, printing nothing. */
export function applyPage(plan: PagePlan, opts: { skipInstall?: boolean; quiet?: boolean } = {}): PageResult {
  if (plan.blocked) throw new Error(plan.blocked);
  // overwrite is for the page file only. Blocks and primitives already in the
  // project may hold the user's edits; `tenso add <name> --overwrite` is the
  // explicit way to take the registry version.
  const items = plan.add ? writePlan(plan.add) : [];
  const { writtenFiles } = writeFiles(plan.files);
  const npm = plan.add ? installPlanDependencies(plan.add, opts) : NO_INSTALL;
  return { plan, items, npm, writtenFiles };
}

export interface LayoutPlan {
  app: App;
  cwd: string;
  preset: ResolvedPreset;
  /** Plan for the navbar and footer; null when there is nothing to install, as when the layout file is kept. */
  add: AddPlan | null;
  locked: { name: string; message: string }[];
  file: PlannedFile;
  /** Pages written before the layout, which render outside it. Absolute paths. */
  outside: string[];
  hints: string[];
}

/** Files under `dir` whose path relative to it matches, skipping dependencies and hidden folders. */
function findFiles(dir: string, match: RegExp, base = dir): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === "node_modules" || entry.name.startsWith(".") ? [] : findFiles(full, match, base);
    }
    return match.test(path.relative(base, full).split(path.sep).join("/")) ? [full] : [];
  });
}

/**
 * Pages tenso wrote before the layout existed: they import blocks and render
 * their own <main>, which a page inside the layout never does. The CLI never
 * rewrites them, so the user is told instead.
 */
function pagesOutsideLayout(adapter: Adapter, cwd: string, config: TensoConfig) {
  const { dir, match } = adapter.pages(cwd, config);
  const blockImport = `from "${config.aliases.blocks}/`;
  // In TanStack the layout is a route file too, and it renders <main>.
  const layoutPath = adapter.layoutPath(cwd, config);
  return findFiles(dir, match).filter((file) => {
    if (file === layoutPath) return false;
    const content = readFileSync(file, "utf-8");
    return content.includes(blockImport) && content.includes("<main>");
  });
}

/**
 * Works out everything `tenso add layout` will do, writing nothing: the shared
 * layout file with a layout code's navbar and footer. An existing layout file
 * is kept without `overwrite`, and then its navbar and footer aren't
 * installed, so no unused components are left behind.
 */
export async function planLayout(code: string, cwd: string, opts: PageOptions = {}): Promise<LayoutPlan> {
  const config = loadConfig(cwd);
  const app = config.app ?? detectApp(cwd);
  const adapter = ADAPTERS[app];
  const preset = await resolveLayout(code, config);
  const layoutPath = adapter.layoutPath(cwd, config);
  const kept = existsSync(layoutPath) && !opts.overwrite;

  const { add, locked, installed, interactive, examples } = kept
    ? { add: null, locked: [], installed: null, interactive: new Set<string>(), examples: () => new Map() }
    : await planBlocks(preset.blocks, cwd);
  const usable = (category: string) =>
    preset.blocks
      .filter((block) => block.category === category && (installed === null || installed.has(block.name)))
      .map((block) => block.name);
  const blocks = { header: usable("navbar"), footer: usable("footer") };
  if (blocks.header.length + blocks.footer.length === 0) {
    throw new Error(`None of the blocks in layout "${code}" can be installed, so there is no layout to write.`);
  }

  const file = plannedFile(
    {
      kind: "layout",
      path: layoutPath,
      content: adapter.buildLayout({ cwd, config, blocks, interactive, examples: examples(opts.content) }),
    },
    opts.overwrite,
  );
  return {
    app,
    cwd,
    preset,
    add,
    locked,
    file,
    outside: pagesOutsideLayout(adapter, cwd, config),
    hints: kept ? [] : [...adapter.layoutHints(cwd, config), ...(add?.hints ?? [])],
  };
}

export interface LayoutResult {
  plan: LayoutPlan;
  items: WrittenItem[];
  npm: NpmInstallResult;
  written: boolean;
}

/** Plans, installs the navbar and footer and writes the layout file, printing nothing. */
export async function runLayout(
  code: string,
  cwd: string,
  opts: PageOptions & { skipInstall?: boolean; quiet?: boolean } = {},
): Promise<LayoutResult> {
  return applyLayout(await planLayout(code, cwd, opts), opts);
}

/** Installs the navbar and footer and writes the layout file of a plan from `planLayout`, printing nothing. */
export function applyLayout(plan: LayoutPlan, opts: { skipInstall?: boolean; quiet?: boolean } = {}): LayoutResult {
  const items = plan.add ? writePlan(plan.add) : [];
  const { writtenFiles } = writeFiles([plan.file]);
  const npm = plan.add ? installPlanDependencies(plan.add, opts) : NO_INSTALL;
  return { plan, items, npm, written: writtenFiles.length > 0 };
}
