import { readdirSync, readFileSync, writeFileSync } from "node:fs";

// Every example in the docs titled as a page or a component (`astro title="src/pages/index.astro"`) becomes a page of
// the test site, so the check and the build fail when an example no longer matches the components. The posts, icons and
// logos they import are in test/site.
const docs = new URL("../../../apps/web/content/docs/", import.meta.url);
const pages = new URL("./site/pages/", import.meta.url);

let count = 0;
for (const file of readdirSync(docs, { recursive: true, encoding: "utf8" })) {
  if (!file.endsWith(".mdx")) continue;
  const source = readFileSync(new URL(file.split("\\").map(encodeURI).join("/"), docs), "utf8");
  for (const [, code] of source.matchAll(/```astro title="src\/(?:pages|components)\/[^"]+"[^\n]*\n([\s\S]*?)```/g)) {
    // The test site is static: a page that answers a form is built as it looks before anyone sends it.
    writeFileSync(
      new URL(`docs-example-${++count}.astro`, pages),
      code!.replace("export const prerender = false;", ""),
    );
  }
}
if (count === 0) throw new Error("No Astro examples found in the docs.");
console.log(`${count} examples from the docs`);
