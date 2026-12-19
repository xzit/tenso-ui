import { readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const pkg = JSON.parse(readFileSync(`${root}package.json`, "utf-8"));

rmSync(`${root}dist`, { recursive: true, force: true });

// @tenso-ui/core is a devDependency, so it is bundled into dist/index.js.
// Everything in "dependencies" stays external and is installed by npm.
await build({
  absWorkingDir: root,
  entryPoints: ["src/index.ts"],
  outfile: "dist/index.js",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  external: Object.keys(pkg.dependencies ?? {}),
  logLevel: "info",
});
