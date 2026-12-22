import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { THEME_SCRIPT, type App } from "@tenso-ui/core";
import { loadConfig } from "../config.js";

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
function withAstroThemeScript(source: string, module: string) {
  if (source.includes(TAG) || !source.startsWith("---\n")) return source;
  const next = afterHead(source, TAG);
  if (next === source) return source;
  return next.replace("---\n", `---\nimport { ThemeScript } from "${module}";\n`);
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
  // It is installed next to utils.
  const module = `${path.posix.dirname(loadConfig(cwd).aliases.utils)}/theme-script`;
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
      edits.push({ file, edit: (source) => withAstroThemeScript(source, module) });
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
