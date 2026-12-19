import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DEFAULT_THEME, encodeThemeId } from "@tenso-ui/core";
import { chromium } from "playwright";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const outDir = `${root}public/previews/`;
const port = Number(process.env.PREVIEWS_PORT ?? 4310);
const base = `http://localhost:${port}`;

// Size in CSS pixels and device scale. previews.config.json is shared with the
// site, which sizes the cards from it; the env vars override it for one run.
const config = JSON.parse(readFileSync(`${root}previews.config.json`, "utf8"));
const width = readNumber("PREVIEWS_WIDTH", config.width);
const height = readNumber("PREVIEWS_HEIGHT", config.height);
const scale = readNumber("PREVIEWS_SCALE", config.scale);
const quality = 82;

function readNumber(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    console.error(`${name} must be a positive number, got "${raw}".`);
    process.exit(1);
  }
  return value;
}

if (width * config.height !== height * config.width) {
  console.warn(
    `${width}×${height} has another aspect ratio than previews.config.json (${config.width}×${config.height}); ` +
      "the cards will crop these screenshots until you update that file too.",
  );
}

// The block renders at the full width, as on a desktop screen, and is scaled
// into a rounded frame with a margin on top and both sides, cut off at the bottom.
const inset = Math.round(width * 0.05);
const radius = 12;
const frameWidth = width - inset * 2;
const blockScale = (frameWidth - 2) / width;
const blockHeight = Math.ceil((height - inset) / blockScale) + 2;
const colors = {
  light: { background: "#f4f4f5", border: "#e4e4e7", shadow: "0 1px 3px rgb(0 0 0 / 0.08)" },
  dark: { background: "#18181b", border: "#3f3f46", shadow: "0 1px 3px rgb(0 0 0 / 0.4)" },
};

// The default theme goes in the hash so the preview loads its fonts from public/fonts.
// Without it the blocks fall back to the system font, which differs per machine
// (SF Pro on macOS, DejaVu Sans on the Ubuntu runner).
const themeId = encodeThemeId(DEFAULT_THEME);

// `path` is under /preview: a block's name, or blocks?blocks=a,b for a whole template page.
function captureHtml(path, theme) {
  const { background, border, shadow } = colors[theme];
  const src = `${base}/preview/${path}#theme=${themeId}&mode=${theme}`;
  return `<!doctype html>
<html><head><style>
  html, body { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; background: ${background}; }
  .frame {
    position: absolute; top: ${inset}px; left: ${inset}px; width: ${frameWidth}px; height: ${height}px;
    box-sizing: border-box; overflow: hidden; border: 1px solid ${border};
    border-radius: ${radius}px ${radius}px 0 0; box-shadow: ${shadow};
  }
  iframe { display: block; border: 0; width: ${width}px; height: ${blockHeight}px; transform: scale(${blockScale}); transform-origin: 0 0; }
</style></head>
<body><div class="frame"><iframe src="${src}"></iframe></div></body></html>`;
}

if (!existsSync(`${root}.next/BUILD_ID`)) {
  console.error("The site isn't built. Run `pnpm build:web` from the repo root first.");
  process.exit(1);
}

const index = JSON.parse(readFileSync(`${root}public/r/index.json`, "utf8"));
const only = new Set(process.argv.slice(2));
const blocks = index
  .filter((entry) => entry.type === "registry:block")
  .map((entry) => entry.name)
  .filter((name) => only.size === 0 || only.has(name));
// The /builder template cards: one screenshot of each whole page, saved as template-<id>,
// inside the default layout (DEFAULT_LAYOUT in src/lib/project.ts).
const layout = { navbar: "navbar-1", footer: "footer-1" };
const templates = JSON.parse(readFileSync(`${root}src/lib/templates.json`, "utf8"))
  .map((template) => ({
    name: `template-${template.id}`,
    path: `blocks?blocks=${[layout.navbar, ...template.blocks, layout.footer].join(",")}`,
  }))
  .filter((template) => only.size === 0 || only.has(template.name));
const shots = [...blocks.map((name) => ({ name, path: name })), ...templates];

const server = spawn(`${root}node_modules/.bin/next`, ["start", "-p", String(port)], {
  cwd: root,
  stdio: ["ignore", "ignore", "inherit"],
});

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(`${base}/preview/${shots[0]?.path ?? "blocks"}`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`The site didn't start on ${base}`);
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  mkdirSync(outDir, { recursive: true });

  for (const { name, path } of shots) {
    for (const theme of ["light", "dark"]) {
      await page.setContent(captureHtml(path, theme), { waitUntil: "load" });
      await page.waitForLoadState("networkidle");
      const frame = page.frames().find((entry) => entry.url().startsWith(`${base}/preview/`));
      if (!frame) throw new Error(`The preview of ${name} didn't load`);
      // The bridge removes data-theme-pending once the theme and its fonts are applied.
      await frame.waitForFunction(() => !("themePending" in document.documentElement.dataset));
      await frame.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
      });
      const png = await page.screenshot({ type: "png" });
      await sharp(png).webp({ quality }).toFile(`${outDir}${name}-${theme}.webp`);
    }
    console.log(`✓ ${name}`);
  }

  if (only.size === 0) {
    const keep = new Set(shots.flatMap(({ name }) => [`${name}-light.webp`, `${name}-dark.webp`]));
    for (const file of readdirSync(outDir)) {
      if (!keep.has(file)) rmSync(`${outDir}${file}`);
    }
  }
  console.log(`Saved ${shots.length * 2} screenshots (${width * scale}×${height * scale} WebP) to public/previews`);
} finally {
  await browser?.close();
  server.kill();
}
