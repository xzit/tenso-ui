import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../../../packages/registry/dist/", import.meta.url));
const pub = fileURLToPath(new URL("../public/", import.meta.url));

if (!existsSync(`${dist}r`)) {
  console.error("Registry not built. Run `pnpm build:registry` from the repo root first.");
  process.exit(1);
}

rmSync(`${pub}r`, { recursive: true, force: true });
cpSync(`${dist}r`, `${pub}r`, { recursive: true });
mkdirSync(`${pub}schema`, { recursive: true });
cpSync(`${dist}wireframe.schema.json`, `${pub}schema/wireframe.json`);
console.log("Registry copied to public/r and public/schema/wireframe.json");

const hasScreenshot = (name, theme) => existsSync(`${pub}previews/${name}-${theme}.webp`);

const index = JSON.parse(readFileSync(`${pub}r/index.json`, "utf8"));
const missing = index
  .filter((entry) => entry.type === "registry:block")
  .filter((entry) => ["light", "dark"].some((theme) => !hasScreenshot(entry.name, theme)))
  .map((entry) => entry.name);
if (missing.length > 0) {
  console.warn(
    `No screenshot yet for ${missing.join(", ")}. Run \`pnpm previews\` from the repo root to capture them.`,
  );
}
