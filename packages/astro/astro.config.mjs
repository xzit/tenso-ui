import { defineConfig } from "astro/config";

// Only for the tests: a site with every block, to compare its HTML with the React version.
export default defineConfig({ srcDir: "./test/site", outDir: "./dist", devToolbar: { enabled: false } });
