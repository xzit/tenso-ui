export interface CssBlockRange {
  /** Index where the content inside the braces starts (after "{"). */
  contentStart: number;
  /** Index where the content ends (before "}"). */
  contentEnd: number;
}

/**
 * Finds `selector { ... }` in a CSS string and returns the range of its content.
 * Handles nested braces, though a token block shouldn't have any.
 * Returns null when the selector isn't found.
 */
export function findCssBlock(css: string, selector: string): CssBlockRange | null {
  const selectorRegex = new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{`);
  const match = selectorRegex.exec(css);
  if (!match) return null;

  const contentStart = match.index + match[0].length;
  let depth = 1;
  let i = contentStart;
  while (i < css.length && depth > 0) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}") depth--;
    i++;
  }
  if (depth !== 0) return null; // unclosed brace, malformed CSS

  return { contentStart, contentEnd: i - 1 };
}

interface VarLine {
  isVar: boolean;
  raw: string;
  indent?: string;
  key?: string;
  value?: string;
}

function parseLines(blockContent: string): VarLine[] {
  return blockContent.split("\n").map((raw) => {
    const match = /^(\s*)--([a-zA-Z0-9-]+):\s*(.+?);\s*$/.exec(raw);
    if (!match) return { isVar: false, raw };
    return { isVar: true, raw, indent: match[1], key: match[2], value: match[3] };
  });
}

export interface VarChange {
  key: string;
  from?: string;
  to: string;
}

export interface MergeResult {
  content: string;
  changes: VarChange[];
}

/**
 * Applies `overrides` (key without "--" → value) to the content of a variables
 * block, keeping every line not in overrides and appending the ones that
 * didn't exist yet.
 */
export function mergeVarsIntoBlock(blockContent: string, overrides: Record<string, string>): MergeResult {
  const lines = parseLines(blockContent);
  const remaining = new Map(Object.entries(overrides));
  const changes: VarChange[] = [];

  const newLines = lines.map((line) => {
    if (!line.isVar || !line.key) return line.raw;
    if (remaining.has(line.key)) {
      const newValue = remaining.get(line.key)!;
      remaining.delete(line.key);
      if (newValue !== line.value) {
        changes.push({ key: line.key, from: line.value, to: newValue });
      }
      return `${line.indent}--${line.key}: ${newValue};`;
    }
    return line.raw;
  });

  if (remaining.size > 0) {
    const indent = lines.find((l) => l.isVar)?.indent ?? "  ";
    // If the block ends with an empty line (the "\n" right before "}"),
    // insert the new variables before it so the closing brace doesn't end up
    // on the same line as the last added variable.
    const trailingBlankIndex = newLines.length > 0 && newLines[newLines.length - 1] === "" ? newLines.length - 1 : -1;
    const insertions: string[] = [];
    for (const [key, value] of remaining) {
      insertions.push(`${indent}--${key}: ${value};`);
      changes.push({ key, to: value });
    }
    if (trailingBlankIndex >= 0) {
      newLines.splice(trailingBlankIndex, 0, ...insertions);
    } else {
      newLines.push(...insertions);
    }
  }

  return { content: newLines.join("\n"), changes };
}

export function applyTokensToCss(
  css: string,
  selector: string,
  overrides: Record<string, string>,
): { css: string; changes: VarChange[]; found: boolean } {
  const block = findCssBlock(css, selector);
  if (!block) return { css, changes: [], found: false };

  const { content, changes } = mergeVarsIntoBlock(css.slice(block.contentStart, block.contentEnd), overrides);

  const newCss = css.slice(0, block.contentStart) + content + css.slice(block.contentEnd);
  return { css: newCss, changes, found: true };
}

export const FONT_IMPORTS_START = "/* tenso/ui fonts */";
export const FONT_IMPORTS_END = "/* end tenso/ui fonts */";

export interface FontImportsResult {
  css: string;
  /** Packages imported now that weren't imported before. */
  added: string[];
  /** Packages that were imported before and no longer are. */
  removed: string[];
}

/**
 * Writes a managed block of `@import "<package>";` lines for the theme's
 * Fontsource packages. CSS requires @import before other rules, so the block
 * goes right after the file's leading @import lines (usually
 * `@import "tailwindcss";`). Re-applying a theme replaces the block, and an
 * empty list removes it.
 */
export function applyFontImports(css: string, packages: string[]): FontImportsResult {
  let base = css;
  let previous: string[] = [];

  const start = css.indexOf(FONT_IMPORTS_START);
  const end = start === -1 ? -1 : css.indexOf(FONT_IMPORTS_END, start);
  if (start !== -1 && end !== -1) {
    const inner = css.slice(start + FONT_IMPORTS_START.length, end);
    previous = [...inner.matchAll(/@import\s+["']([^"']+)["']/g)].map((m) => m[1]!);
    let after = end + FONT_IMPORTS_END.length;
    if (css[after] === "\n") after++;
    base = css.slice(0, start) + css.slice(after);
  }

  const unique = [...new Set(packages)];
  const added = unique.filter((p) => !previous.includes(p));
  const removed = previous.filter((p) => !unique.includes(p));
  if (unique.length === 0) return { css: base, added, removed };

  const block = [FONT_IMPORTS_START, ...unique.map((p) => `@import "${p}";`), FONT_IMPORTS_END].join("\n");

  // Find the end of the leading run of @import / @charset lines, skipping
  // blank lines and comments in between.
  const lines = base.split("\n");
  let insertAt = 0;
  let inComment = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trim();
    if (inComment) {
      if (line.includes("*/")) inComment = false;
      continue;
    }
    if (line === "") continue;
    if (line.startsWith("/*")) {
      if (!line.includes("*/")) inComment = true;
      continue;
    }
    if (/^@(import|charset)\b/.test(line)) {
      insertAt = i + 1;
      continue;
    }
    break;
  }

  lines.splice(insertAt, 0, block);
  return { css: lines.join("\n"), added, removed };
}
