import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { THEME_SCRIPT, type App, type TensoConfig } from "@tenso-ui/core";
import { aliasToFsPath, loadConfig } from "../config.js";

const TAG = "<ThemeScript />";

/** Inserts a line right after the opening `<head>`, indented one level more. */
function afterHead(source: string, line: string) {
  return source.replace(/^([ \t]*)<head>[ \t]*$/m, (head, indent: string) => `${head}\n${indent}  ${line}`);
}

/**
 * Adds the script to a React root document: the tag in its `<head>`, and `suppressHydrationWarning` on `<html>`
 * because the script changes its class before React loads. Returns null when the file isn't shaped as expected.
 */
export function withThemeScript(source: string, module: string): string | null {
  if (source.includes(TAG)) return source;
  if (!/<html\b/.test(source)) return null;
  let next = source;
  if (!/^[ \t]*<head>[ \t]*$/m.test(next)) {
    next = next.replace(/^([ \t]*)<body\b/m, (body, indent: string) => `${indent}<head>\n${indent}</head>\n${body}`);
  }
  next = afterHead(next, TAG);
  if (!next.includes(TAG)) return null;
  if (!next.includes("suppressHydrationWarning")) next = next.replace("<html ", "<html suppressHydrationWarning ");
  return `import { ThemeScript } from "${module}";\n${next}`;
}

/** The same for an Astro page or layout, whose imports go in the frontmatter. */
function withAstroThemeScript(source: string, config: TensoConfig) {
  if (source.includes(TAG) || !source.startsWith("---\n")) return source;
  const next = afterHead(source, TAG);
  if (next === source) return source;
  const module = themeScriptModule(config);
  const line =
    config.ui === "astro" ? `import ThemeScript from "${module}.astro";` : `import { ThemeScript } from "${module}";`;
  return next.replace("---\n", `---\n${line}\n`);
}

/** Import path of theme-script, which is installed next to utils. */
function themeScriptModule(config: TensoConfig) {
  return `${path.posix.dirname(config.aliases.utils)}/theme-script`;
}

/**
 * Adds the script to an Astro file the CLI is about to write, when the project already has theme-script: each page
 * outside a layout has a `<head>` of its own, so one without it would stay light on a dark site.
 */
export function withInstalledThemeScript(source: string, cwd: string, config: TensoConfig) {
  const file = `${aliasToFsPath(themeScriptModule(config), cwd)}.${config.ui === "astro" ? "astro" : "tsx"}`;
  return existsSync(path.join(cwd, file)) ? withAstroThemeScript(source, config) : source;
}

function astroFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return astroFiles(full);
    return entry.name.endsWith(".astro") ? [full] : [];
  });
}

/** The root document of each React starter `create` runs. */
const ROOT_DOCUMENTS: Partial<Record<App, string>> = {
  next: "src/app/layout.tsx",
  "react-router": "app/root.tsx",
  tanstack: "src/routes/__root.tsx",
};

/**
 * Puts the theme script in a project `create` just made, so the site follows the system's light or dark mode without
 * a flash. Only for new projects: elsewhere the root document is the user's. Returns the files it changed.
 */
export function addThemeScript(cwd: string, app: App): string[] {
  const config = loadConfig(cwd);
  const module = themeScriptModule(config);
  const edits: { file: string; edit: (source: string) => string | null }[] = [];
  const root = ROOT_DOCUMENTS[app];
  if (root) edits.push({ file: path.join(cwd, root), edit: (source) => withThemeScript(source, module) });
  if (app === "spa") {
    // React doesn't run a script it renders in the browser, so a page with no server render needs it in the HTML.
    edits.push({
      file: path.join(cwd, "index.html"),
      edit: (source) =>
        source.includes(THEME_SCRIPT) ? source : afterHead(source, `<script>${THEME_SCRIPT}</script>`),
    });
  }
  if (app === "astro") {
    for (const file of astroFiles(path.join(cwd, "src"))) {
      edits.push({ file, edit: (source) => withAstroThemeScript(source, config) });
    }
  }
  return edits.flatMap(({ file, edit }) => {
    if (!existsSync(file)) return [];
    const source = readFileSync(file, "utf-8");
    const next = edit(source);
    if (next === null || next === source) return [];
    writeFileSync(file, next, "utf-8");
    return [path.relative(cwd, file)];
  });
}
