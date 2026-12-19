/** Writes src/palette.ts from @radix-ui/colors; see palette-source.ts. */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { paletteP3Source, paletteSource, RADIX_VERSION, SCALE_ORDER } from "./palette-source.js";

const out = fileURLToPath(new URL("../src/palette.ts", import.meta.url));
writeFileSync(out, paletteSource(), "utf-8");
console.log(`✓ ${out} (@radix-ui/colors ${RADIX_VERSION}, ${SCALE_ORDER.length} scales)`);

const outP3 = fileURLToPath(new URL("../src/palette-p3.ts", import.meta.url));
writeFileSync(outP3, paletteP3Source(), "utf-8");
console.log(`✓ ${outP3} (Display P3 sources of the custom palette generator)`);
