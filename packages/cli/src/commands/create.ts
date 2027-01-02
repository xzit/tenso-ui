import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pc } from "../colors.js";
import prompts from "prompts";
import { childEnv, type PackageManager } from "../package-manager.js";
import { decodePreset, encodePreset, uiSchema, type App, type Ui } from "@tenso-ui/core";
import { defaultConfig, loadConfig, saveConfig } from "../config.js";
import { pageComponentName, resolveLayout, routeSegments } from "../operations/page.js";
import { addThemeScript } from "../operations/theme-script.js";
import { assertNodeVersion } from "../node-version.js";
import { parseJsonc } from "../project-paths.js";
import { resolveTheme } from "../theme-client.js";
import { addCommand } from "./add.js";
import { initCommand } from "./init.js";
import { addLayoutCommand, addPageCommand } from "./page.js";
import { applyFonts, themeUseCommand } from "./theme.js";
import { tensoCommand } from "../invocation.js";

/**
 * The name people type and read for each app. The single-page app is "vite"
 * on the command line, but "spa" in wireframe.json: what decides where pages
 * go is that it has no file router, and a Vite project can have one.
 */
export const APP_NAMES: Record<App, string> = {
  next: "next",
  "react-router": "react-router",
  tanstack: "tanstack",
  spa: "vite",
  astro: "astro",
};

/** Parses --app: the names in APP_NAMES, plus "spa" as wireframe.json spells it. */
export function parseApp(value: string): App {
  const entry = Object.entries(APP_NAMES).find(([app, name]) => value === name || value === app);
  if (!entry) {
    throw new Error(`Unknown app "${value}". Use one of: ${Object.values(APP_NAMES).join(", ")}.`);
  }
  return entry[0] as App;
}

/** A starter create can run: an app with a component library, both as wireframe.json stores them. */
interface Starter {
  app: App;
  ui: Ui;
  /** Shown in the framework prompt and while creating. */
  title: string;
  scaffold(name: string, parent: string, pm: PackageManager): void;
  /** Files of the starter that answer "/", and what only they use, replaced by a page for "/". */
  home: string[];
  /** npm package of a framework that doesn't start on a Node.js it doesn't support, so create checks it first. */
  strictNode?: string;
}

/**
 * Every app and ui pair create supports. A new framework or component library
 * is a new row; --app and --ui are checked against this list before anything runs.
 * The first row of an app is the one it gets without --ui.
 */
export const STARTERS: Starter[] = [
  { app: "next", ui: "react", title: "Next.js (App Router)", scaffold: scaffoldNext, home: ["src/app/page.tsx"] },
  {
    app: "react-router",
    ui: "react",
    title: "React Router (framework mode)",
    scaffold: scaffoldReactRouter,
    home: ["app/routes/home.tsx", "app/welcome"],
  },
  {
    app: "tanstack",
    ui: "react",
    title: "TanStack Start",
    scaffold: scaffoldTanStack,
    home: ["src/routes/index.tsx"],
  },
  { app: "spa", ui: "react", title: "Vite + React (single page, no router)", scaffold: scaffoldVite, home: [] },
  {
    app: "astro",
    ui: "astro",
    title: "Astro (experimental)",
    scaffold: (name, parent, pm) => scaffoldAstro(name, parent, pm, ["tailwind"]),
    home: ["src/pages/index.astro"],
    strictNode: "astro",
  },
  {
    app: "astro",
    ui: "react",
    title: "Astro + React",
    scaffold: (name, parent, pm) => scaffoldAstro(name, parent, pm, ["react", "tailwind"]),
    home: ["src/pages/index.astro"],
    strictNode: "astro",
  },
];

/** The starter for an app and ui, or the app's first one without ui. Throws an error that names what the app supports. */
export function findStarter(app: App, ui?: Ui): Starter {
  const starter = STARTERS.find((entry) => entry.app === app && (ui === undefined || entry.ui === ui));
  if (starter) return starter;
  const supported = STARTERS.filter((entry) => entry.app === app).map((entry) => entry.ui);
  throw new Error(`--ui ${ui} isn't supported with --app ${APP_NAMES[app]}. Use: ${supported.join(", ")}.`);
}

const PACKAGE_MANAGERS: PackageManager[] = ["pnpm", "npm", "yarn", "bun"];
/** Example page: hero-1 (3), by its id in packages/registry/ids.json. */
export const STARTER_PRESET = encodePreset([3]);
/** Example layout: navbar-1 (1) and footer-1 (17). */
export const STARTER_LAYOUT = encodePreset([1, 17]);

export interface CreateOptions {
  /** App framework: next, react-router, tanstack, vite (or spa) or astro. */
  app?: string;
  /** Component library: react or astro. Defaults to the app's first starter, or to the pick in the prompt. */
  ui?: string;
  packageManager?: string;
  /** "route=code" pairs, e.g. "/=j9wepu". */
  pages?: string[];
  /** Layout code for the navbar and footer every page shares. */
  layout?: string;
  theme?: string;
  /** Write each block's example content as props in the pages. Defaults to true. */
  content?: boolean;
  example?: boolean;
  yes?: boolean;
}

export interface PageSpec {
  route: string;
  segments: string[];
  code: string;
}

/**
 * Parses --page values ("/pricing=GpU5c2"). Uses "=" because ":" starts a
 * dynamic segment in React Router. Checks every route and code before any
 * project is created.
 */
export function parsePageSpecs(values: string[]): PageSpec[] {
  const specs = values.map((value) => {
    const at = value.lastIndexOf("=");
    if (at <= 0 || at === value.length - 1) {
      throw new Error(`--page takes route=code, e.g. --page /=j9wepu or --page /pricing=GpU5c2 (got "${value}").`);
    }
    const route = value.slice(0, at);
    const code = value.slice(at + 1);
    const segments = routeSegments(route);
    decodePreset(code);
    return { route: `/${segments.join("/")}`, segments, code };
  });
  const seen = new Set<string>();
  for (const spec of specs) {
    if (seen.has(spec.route)) throw new Error(`--page ${spec.route} is given twice.`);
    seen.add(spec.route);
  }
  return specs;
}

/** The package manager that launched the CLI (npx, pnpm dlx, yarn dlx, bunx), or npm. */
export function detectInvokingPackageManager(userAgent = process.env.npm_config_user_agent ?? ""): PackageManager {
  const name = userAgent.split("/")[0];
  return PACKAGE_MANAGERS.includes(name as PackageManager) ? (name as PackageManager) : "npm";
}

function run(command: string, args: string[], cwd: string) {
  console.log(pc.dim(`$ ${command} ${args.join(" ")}`));
  const result = spawnSync(command, args, {
    cwd,
    env: childEnv(),
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.error || result.status !== 0) {
    throw new Error(result.error?.message ?? `"${command} ${args.join(" ")}" exited with code ${result.status}`);
  }
}

/** Runs a package from npm without installing it, e.g. create-next-app. */
function runPackage(pm: PackageManager, pkg: string, args: string[], cwd: string) {
  if (pm === "pnpm") return run("pnpm", ["dlx", pkg, ...args], cwd);
  if (pm === "bun") return run("bunx", [pkg, ...args], cwd);
  // Yarn 1 has no dlx, so yarn projects use npx for the one-off creator.
  return run("npx", ["-y", pkg, ...args], cwd);
}

/** Runs a binary installed in the project, e.g. astro. */
function runBinary(pm: PackageManager, bin: string, args: string[], cwd: string) {
  if (pm === "pnpm") return run("pnpm", ["exec", bin, ...args], cwd);
  if (pm === "yarn") return run("yarn", [bin, ...args], cwd);
  if (pm === "bun") return run("bunx", [bin, ...args], cwd);
  return run("npx", [bin, ...args], cwd);
}

function install(pm: PackageManager, cwd: string, packages: string[] = [], dev = false) {
  if (packages.length === 0) return run(pm, ["install"], cwd);
  const verb = pm === "npm" ? "install" : "add";
  // -D means "dev dependency" in npm, pnpm, yarn and bun alike (pnpm has no --dev).
  const devFlag = "-D";
  return run(pm, [verb, ...(dev ? [devFlag] : []), ...packages], cwd);
}

/**
 * Adds `"@/*": ["./src/*"]` to a tsconfig. Inserts it as text when the file
 * already has compilerOptions, so comments in the file are kept.
 */
export function addPathAlias(file: string) {
  const text = readFileSync(file, "utf-8");
  const parsed = parseJsonc(text) as { compilerOptions?: { paths?: Record<string, string[]> } };
  if (parsed.compilerOptions?.paths?.["@/*"]) return;

  const match = /"compilerOptions"\s*:\s*\{/.exec(text);
  if (match && !parsed.compilerOptions?.paths) {
    const at = match.index + match[0].length;
    const rest = text.slice(at);
    const empty = /^\s*\}/.test(rest);
    const insert = `\n    "paths": { "@/*": ["./src/*"] }${empty ? "\n  " : ","}`;
    writeFileSync(file, text.slice(0, at) + insert + rest, "utf-8");
    return;
  }

  const compilerOptions = { ...parsed.compilerOptions };
  compilerOptions.paths = { ...compilerOptions.paths, "@/*": ["./src/*"] };
  writeFileSync(file, `${JSON.stringify({ ...parsed, compilerOptions }, null, 2)}\n`, "utf-8");
}

function scaffoldNext(name: string, parent: string, pm: PackageManager) {
  runPackage(
    pm,
    "create-next-app@latest",
    [name, "--ts", "--tailwind", "--app", "--src-dir", "--eslint", "--import-alias", "@/*", `--use-${pm}`, "--yes"],
    parent,
  );
  const dir = path.join(parent, name);
  // The starter's CSS sets an unlayered body font and its own colors, which
  // would win over the token layer, and its layout loads Geist from Google
  // Fonts. Start clean: fonts come from "tenso theme use" (Fontsource).
  writeFileSync(path.join(dir, "src/app/globals.css"), `@import "tailwindcss";\n`, "utf-8");
  writeFileSync(path.join(dir, "src/app/layout.tsx"), NEXT_LAYOUT, "utf-8");
}

const NEXT_LAYOUT = `import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "My site",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
`;

const VITE_CONFIG = `import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
`;

function scaffoldVite(name: string, parent: string, pm: PackageManager) {
  runPackage(pm, "create-vite@latest", [name, "--template", "react-ts", "--no-interactive"], parent);
  const dir = path.join(parent, name);
  install(pm, dir);
  install(pm, dir, ["tailwindcss", "@tailwindcss/vite"]);
  install(pm, dir, ["@types/node"], true);

  for (const file of ["vite.config.ts", "vite.config.js"]) rmSync(path.join(dir, file), { force: true });
  writeFileSync(path.join(dir, "vite.config.ts"), VITE_CONFIG, "utf-8");
  for (const file of ["tsconfig.json", "tsconfig.app.json"]) {
    if (existsSync(path.join(dir, file))) addPathAlias(path.join(dir, file));
  }
  writeFileSync(path.join(dir, "src/index.css"), `@import "tailwindcss";\n`, "utf-8");
}

function scaffoldReactRouter(name: string, parent: string, pm: PackageManager) {
  runPackage(pm, "create-react-router@latest", [name, "--yes", "--no-install", "--no-git-init"], parent);
  const dir = path.join(parent, name);
  install(pm, dir);
  // Same clean start as Next.js: no starter colors or Google Fonts link. The
  // welcome screen goes with the starter home page, in writePages. The
  // template already has Tailwind v4 and the "~/*" alias.
  writeFileSync(path.join(dir, "app/app.css"), `@import "tailwindcss";\n`, "utf-8");
  const rootFile = path.join(dir, "app/root.tsx");
  if (existsSync(rootFile)) {
    const root = readFileSync(rootFile, "utf-8");
    writeFileSync(rootFile, root.replace(/export const links[^\n]*=\s*\(\)\s*=>\s*\[[\s\S]*?\n\];\n\n?/, ""), "utf-8");
  }
}

function scaffoldTanStack(name: string, parent: string, pm: PackageManager) {
  // The TanStack CLI replaced create-start-app and @tanstack/create-start. Without examples, the starter is one
  // route, the root document and styles.css; Tailwind CSS v4 and the "@/*" alias come with it.
  runPackage(
    pm,
    "@tanstack/cli@latest",
    [
      "create",
      name,
      "--framework",
      "react",
      "--package-manager",
      pm,
      "--no-examples",
      "--no-git",
      "--no-toolchain",
      "--no-intent",
      "--non-interactive",
    ],
    parent,
  );
  // Same clean start as the other starters: its CSS sets unlayered styles that would win over the token layer.
  writeFileSync(path.join(parent, name, "src/styles.css"), `@import "tailwindcss";\n`, "utf-8");
  // The default title, as create sets for Next.js; each page sets its own in head().
  const rootFile = path.join(parent, name, "src/routes/__root.tsx");
  if (existsSync(rootFile)) {
    writeFileSync(rootFile, readFileSync(rootFile, "utf-8").replace("'TanStack Start Starter'", "'My site'"), "utf-8");
  }
}

function scaffoldAstro(name: string, parent: string, pm: PackageManager, integrations: string[]) {
  runPackage(
    pm,
    "create-astro@latest",
    [name, "--template", "minimal", "--no-install", "--yes", "--skip-houston"],
    parent,
  );
  const dir = path.join(parent, name);
  install(pm, dir);
  runBinary(pm, "astro", ["add", ...integrations, "--yes"], dir);
  addPathAlias(path.join(dir, "tsconfig.json"));
}

/**
 * Removes the starter files the pages replace. Without pages (--no-example)
 * nothing is removed, so the starter's own home page still builds.
 */
export function removeStarterFiles(dir: string, starter: Starter, specs: PageSpec[]) {
  // React Router only knows the routes in app/routes.ts, which any page rewrites without the starter's.
  if (specs.some((spec) => spec.segments.length === 0) || (starter.app === "react-router" && specs.length > 0)) {
    for (const file of starter.home) rmSync(path.join(dir, file), { recursive: true, force: true });
    // create-next-app generates route types for the starter page; drop them so tsc doesn't look for it.
    if (starter.app === "next") rmSync(path.join(dir, ".next"), { recursive: true, force: true });
  }
  // Any page replaces the starter App.tsx, the only file that imports App.css,
  // whose unlayered styles would win over the token layer.
  if (starter.app === "spa" && specs.length > 0) rmSync(path.join(dir, "src/App.css"), { force: true });
}

/** app/routes.ts for a new React Router project, with every page (inside the layout when there is one). */
function reactRouterRoutes(specs: PageSpec[], layout: boolean) {
  const lines = specs.map((spec) =>
    spec.segments.length === 0
      ? `index("routes/home.tsx")`
      : `route("${spec.segments.join("/")}", "routes/${spec.segments.join("/")}.tsx")`,
  );
  const used = ["index", "route"].filter((fn) => lines.some((line) => line.startsWith(`${fn}(`)));
  if (layout) used.unshift("layout");
  const body = layout
    ? `  layout("layouts/site-layout.tsx", [\n${lines.map((line) => `    ${line},`).join("\n")}\n  ]),`
    : lines.map((line) => `  ${line},`).join("\n");
  return `import { type RouteConfig, ${used.join(", ")} } from "@react-router/dev/routes";\n\nexport default [\n${body}\n] satisfies RouteConfig;\n`;
}

/** src/App.tsx for a new Vite project: renders the home page (or the first page). */
function spaApp(dir: string, specs: PageSpec[], layout: boolean) {
  const { components } = loadConfig(dir).aliases;
  const base = components.endsWith("/components") ? components.slice(0, -"components".length) : "./";
  const home = specs.find((spec) => spec.segments.length === 0) ?? specs[0]!;
  const file = home.segments.join("/") || "home";
  const name = pageComponentName(home.segments);
  const imports = [
    ...(layout ? [`import SiteLayout from "${base}components/site-layout";`] : []),
    `import ${name} from "${base}pages/${file}";`,
  ];
  const element = layout ? `<SiteLayout>\n      <${name} />\n    </SiteLayout>` : `<${name} />`;
  return `${imports.join("\n")}\n\nexport default function App() {\n  return (\n    ${element}\n  );\n}\n`;
}

async function writePages(
  dir: string,
  starter: Starter,
  specs: PageSpec[],
  layoutCode: string | undefined,
  content: boolean | undefined,
) {
  const layout = Boolean(layoutCode);
  removeStarterFiles(dir, starter, specs);
  // The layout goes first: pages render inside it when its file exists. Its hints are about wiring routes, which
  // create does itself below.
  if (layoutCode) {
    console.log(pc.bold("\nLayout"));
    await addLayoutCommand(layoutCode, dir, { content, noHints: true });
  }
  for (const spec of specs) {
    console.log(pc.bold(`\nPage ${spec.route}`));
    await addPageCommand(spec.route, spec.code, dir, {
      content,
      noHints: starter.app !== "spa" || spec.segments.length === 0,
    });
  }
  if (starter.app === "react-router") {
    writeFileSync(path.join(dir, "app/routes.ts"), reactRouterRoutes(specs, layout), "utf-8");
    console.log(pc.green("✓ Wrote app/routes.ts with every page"));
  }
  if (starter.app === "spa") {
    writeFileSync(path.join(dir, "src/App.tsx"), spaApp(dir, specs, layout), "utf-8");
    console.log(pc.green("✓ src/App.tsx renders the home page"));
    if (specs.length > 1) {
      console.log(
        pc.yellow(
          "⚠ A Vite single-page app has no router, so only the home page is shown. Use --app react-router for several pages.",
        ),
      );
    }
  }
}

/**
 * Fails early when the package manager isn't installed: the starter would
 * otherwise die with a bare "spawnSync bunx ENOENT".
 */
export function assertPackageManager(pm: PackageManager) {
  const result = spawnSync(pm, ["--version"], { stdio: "ignore", shell: process.platform === "win32" });
  if (result.error || result.status !== 0) {
    throw new Error(
      `${pm} isn't installed, or isn't on your PATH. Install it, or pick another package manager with --pm (${PACKAGE_MANAGERS.join(", ")}).`,
    );
  }
}

/** Makes the new site follow the system's light or dark mode. Runs last: Astro's `<head>` is in the pages written above. */
async function setUpColorMode(dir: string, app: App) {
  console.log(pc.bold("\nLight and dark mode"));
  // A single-page app gets the plain script in index.html, with no component to install.
  if (app !== "spa") await addCommand(["theme-script"], dir);
  const files = addThemeScript(dir, app);
  if (files.length > 0) {
    console.log(pc.green(`✓ ${files.join(", ")} follows the system's light or dark mode`));
  } else {
    console.log(
      pc.yellow(
        "⚠ Couldn't find the page's <head>. See https://ui.tenso.co/docs/theming#light-and-dark-mode to add it.",
      ),
    );
  }
}

function isUsableTarget(dir: string) {
  return !existsSync(dir) || readdirSync(dir).length === 0;
}

export async function createCommand(name: string | undefined, cwd: string, opts: CreateOptions = {}) {
  const flagApp = opts.app === undefined ? undefined : parseApp(opts.app);
  if (opts.ui !== undefined && !uiSchema.safeParse(opts.ui).success) {
    throw new Error(`Unknown ui "${opts.ui}". Use one of: ${uiSchema.options.join(", ")}.`);
  }
  const ui = opts.ui as Ui | undefined;
  // With an app, the pair is checked now; without one, the prompt offers every app, or the ones that support --ui.
  const flagStarter = flagApp && findStarter(flagApp, ui);
  const choices = STARTERS.filter((starter) => ui === undefined || starter.ui === ui);
  if (choices.length === 0) {
    throw new Error(
      `--ui ${ui} isn't supported yet. Use: ${[...new Set(STARTERS.map((entry) => entry.ui))].join(", ")}.`,
    );
  }
  if (opts.packageManager && !PACKAGE_MANAGERS.includes(opts.packageManager as PackageManager)) {
    throw new Error(`Unknown package manager "${opts.packageManager}". Use one of: ${PACKAGE_MANAGERS.join(", ")}.`);
  }

  // Check every code before the starter runs, so a typo doesn't leave a half-made project behind.
  const specs = parsePageSpecs(opts.pages ?? []);
  // The layout is checked against the registry too: a valid code can still hold blocks that aren't a navbar or
  // footer, and finding out after the starter ran would leave a half-made project. The new project gets the
  // default registry, so that is the one to ask.
  if (opts.layout !== undefined) await resolveLayout(opts.layout, defaultConfig());
  if (opts.theme !== undefined) resolveTheme(opts.theme);

  const interactive = !opts.yes && process.stdin.isTTY;
  // Like init: without a terminal nobody can answer, and silently picking defaults would build the wrong project.
  if (!opts.yes && !interactive && (!name || !flagApp)) {
    throw new Error(
      `tenso create needs a terminal to ask for the ${!name ? "project name" : "framework"}. Pass a name and --app, or --yes to use my-site and Next.js, e.g. "${tensoCommand("create my-site --app next")}".`,
    );
  }
  const answers: { name?: string; starter?: Starter } = interactive
    ? await prompts([
        {
          type: name ? null : "text",
          name: "name",
          message: "Project name",
          initial: "my-site",
        },
        {
          type: flagApp ? null : "select",
          name: "starter",
          message: "Which framework?",
          choices: choices.map((starter) => ({ title: starter.title, value: starter })),
        },
      ])
    : {};

  const projectName = (name ?? answers.name ?? "my-site").trim();
  const starter = flagStarter ?? answers.starter ?? choices[0]!;
  const pm = (opts.packageManager as PackageManager | undefined) ?? detectInvokingPackageManager();
  if (!projectName) {
    console.log(pc.red("Cancelled."));
    return;
  }

  const dir = path.resolve(cwd, projectName);
  if (!isUsableTarget(dir)) {
    throw new Error(
      `${dir} already exists and isn't empty. Pick another name or run "${tensoCommand("init")}" inside it.`,
    );
  }
  assertPackageManager(pm);
  if (starter.strictNode) assertNodeVersion(starter.strictNode);
  const parent = path.dirname(dir);
  const folder = path.basename(dir);

  console.log(pc.bold(`\nCreating ${folder} with ${starter.title} and ${pm}\n`));
  starter.scaffold(folder, parent, pm);

  console.log(pc.bold("\nSetting up tenso/ui\n"));
  await initCommand(dir, { yes: true, nextHint: false, ui: starter.ui });
  // init guesses app and ui from package.json; create knows them, so it writes them as picked.
  saveConfig(dir, { ...loadConfig(dir), app: starter.app, ui: starter.ui });
  if (opts.theme) {
    await themeUseCommand(opts.theme, dir);
  } else {
    const fonts = applyFonts(dir);
    console.log(pc.green(`✓ Loaded the default font with ${fonts.join(", ")}`));
  }

  const example = specs.length === 0 && opts.example !== false;
  const pages = example ? [{ route: "/", segments: [], code: STARTER_PRESET }] : specs;
  const layout = opts.layout ?? (example ? STARTER_LAYOUT : undefined);
  if (pages.length > 0) await writePages(dir, starter, pages, layout, opts.content);

  await setUpColorMode(dir, starter.app);

  const dev = pm === "npm" ? "npm run dev" : `${pm} dev`;
  console.log(`\n${pc.green("Done.")} Next steps:\n\n  cd ${path.relative(cwd, dir) || "."}\n  ${dev}\n`);
}
