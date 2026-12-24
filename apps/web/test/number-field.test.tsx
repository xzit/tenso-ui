import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

// The registry build already brings esbuild; this app has no other use for it.
const { build } = createRequire(new URL("../../../packages/registry/package.json", import.meta.url))("esbuild");

// The browser steps the number, so this one needs a real page.
const skip = existsSync(chromium.executablePath()) ? false : "Chromium isn't installed";

const page = `
import * as React from "react";
import { createRoot } from "react-dom/client";
import { NumberField } from "@/components/ui/number-field";
window.log = [];
createRoot(document.getElementById("root")).render(
  <NumberField min={1} max={3} defaultValue={1} onChange={(event) => window.log.push(event.target.value)} />,
);
`;

test("number field buttons step the input, tell onChange and stop at its limits", { skip }, async () => {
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
    const press = async (name: string) => {
      for (let i = 0; i < 3; i++) await tab.getByLabel(name).click();
    };
    await press("Increase");
    assert.equal(await tab.locator("input").inputValue(), "3");
    await press("Decrease");
    assert.equal(await tab.locator("input").inputValue(), "1");
    assert.deepEqual(await tab.evaluate("window.log"), ["2", "3", "2", "1"]);
  } finally {
    await browser.close();
  }
});
