import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FONTS } from "@tenso-ui/core";

/**
 * Copies one Latin woff2 per catalog font from its Fontsource package into
 * public/fonts, plus a manifest the preview bridge and the font pickers read.
 *
 * The files come from the same packages "tenso theme use" installs, so the
 * site renders exactly what a user's project gets. Only the Latin subset of
 * the upright style is copied (the variable file when the font has one), and
 * the site never imports a font's CSS, so a font is downloaded only when a
 * preview or a picker asks for it.
 *
 * To add a font: append it to the catalog (packages/core/src/theme-catalog.ts),
 * add its package to apps/web devDependencies and run this script again.
 */

const require = createRequire(import.meta.url);
const out = fileURLToPath(new URL("../public/fonts/", import.meta.url));

/** Finds the Latin, upright @font-face of a Fontsource index.css. */
function latinFace(css) {
  const pattern = /\/\*\s*([a-z0-9-]+)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g;
  for (const [, name, body] of css.matchAll(pattern)) {
    // Only the basic Latin face: "-latin-ext-" holds extra accented letters, not A to Z.
    if (!/-latin-(?!ext-)[a-z0-9-]*normal$/.test(name)) continue;
    const family = /font-family:\s*'([^']+)'/.exec(body)?.[1];
    const weight = /font-weight:\s*([^;]+);/.exec(body)?.[1]?.trim();
    const file = /url\((\.\/files\/[^)]+\.woff2)\)/.exec(body)?.[1];
    if (family && weight && file) return { family, weight, file };
  }
  return null;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const manifest = {};
const missing = [];
for (const font of FONTS) {
  let pkgDir;
  try {
    pkgDir = dirname(require.resolve(`${font.package}/package.json`));
  } catch {
    missing.push(font.package);
    continue;
  }
  const indexCss = join(pkgDir, "index.css");
  const face = existsSync(indexCss) ? latinFace(readFileSync(indexCss, "utf8")) : null;
  if (!face) throw new Error(`No Latin @font-face found in ${font.package}/index.css.`);
  if (face.family !== font.family) {
    throw new Error(
      `${font.package} registers "${face.family}", but the catalog says "${font.family}" for ${font.id}.`,
    );
  }
  copyFileSync(join(pkgDir, face.file), `${out}${font.id}.woff2`);
  manifest[font.id] = { family: face.family, weight: face.weight, file: `/fonts/${font.id}.woff2` };
}

if (missing.length > 0) {
  console.error(
    `Missing font packages: ${missing.join(", ")}.\nAdd them to apps/web devDependencies (pnpm --filter web add -D <package>) and run again.`,
  );
  process.exit(1);
}

writeFileSync(`${out}manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Copied ${FONTS.length} fonts to public/fonts`);
