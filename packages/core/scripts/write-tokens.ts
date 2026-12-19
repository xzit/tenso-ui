import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { tokenLayerCss } from "../src/tokens.js";

const out = fileURLToPath(new URL("../../../styles/tokens.css", import.meta.url));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, tokenLayerCss(), "utf-8");
console.log(`✓ ${out}`);
