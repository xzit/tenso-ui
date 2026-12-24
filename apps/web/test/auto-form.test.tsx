import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

// The registry build already brings esbuild; this app has no other use for it.
const { build } = createRequire(new URL("../../../packages/registry/package.json", import.meta.url))("esbuild");

// The browser fires the events and sends the form, so this one needs a real page.
const skip = existsSync(chromium.executablePath()) ? false : "Chromium isn't installed";

const page = `
import * as React from "react";
import { createRoot } from "react-dom/client";
import { AutoForm } from "@/components/ui/auto-form";
window.log = [];
const save = (event) => {
  event.preventDefault();
  window.log.push([...new FormData(event.currentTarget).values()].join());
};
createRoot(document.getElementById("root")).render(
  <>
    <AutoForm id="filters" onSubmit={save}>
      <input type="checkbox" name="size" value="s" aria-label="Small" />
      <input type="checkbox" name="size" value="m" aria-label="Medium" />
    </AutoForm>
    <select name="sort" form="filters"><option>featured</option><option>newest</option></select>
    <input aria-label="Other" />
  </>,
);
`;

test("auto form sends quick changes once, with the fields linked to it", { skip }, async () => {
  const web = fileURLToPath(new URL("../", import.meta.url));
  const { outputFiles } = await build({
    stdin: { contents: page, loader: "tsx", resolveDir: web },
    tsconfig: `${web}tsconfig.json`,
    define: { "process.env.NODE_ENV": '"production"' },
    jsx: "automatic",
    bundle: true,
    write: false,
  });
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage();
    await tab.setContent('<div id="root"></div>');
    await tab.addScriptTag({ content: outputFiles[0].text });
    await tab.getByLabel("Other").fill("x");
    await tab.getByLabel("Small").check();
    await tab.getByLabel("Medium").check();
    await tab.waitForTimeout(700);
    await tab.locator("select").selectOption("newest");
    await tab.waitForTimeout(700);
    assert.deepEqual(await tab.evaluate("window.log"), ["s,m,featured", "s,m,newest"]);
  } finally {
    await browser.close();
  }
});
