import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

// The registry build already brings esbuild; this app has no other use for it.
const { build } = createRequire(new URL("../../../packages/registry/package.json", import.meta.url))("esbuild");

// The buttons depend on what the browser keeps in the input, so this one needs a real page.
const skip = existsSync(chromium.executablePath()) ? false : "Chromium isn't installed";

const page = `
import * as React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { NumberField } from "@/components/ui/number-field";
const root = createRoot(document.getElementById("root"));
window.show = (quantity) => flushSync(() => root.render(<NumberField min={1} max={5} defaultValue={quantity} />));
`;

test("number field buttons follow a new default, and what the reader typed over it", { skip }, async () => {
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
    const show = (quantity: number) => tab.evaluate(`show(${quantity})`);
    const state = async () => {
      // Lets effects and the render they ask for finish.
      await tab.evaluate("new Promise((done) => requestAnimationFrame(() => setTimeout(done)))");
      return [
        await tab.locator("input").inputValue(),
        await tab.getByLabel("Decrease").isDisabled(),
        await tab.getByLabel("Increase").isDisabled(),
      ];
    };
    await show(1);
    assert.deepEqual(await state(), ["1", true, false]);
    await show(2);
    assert.deepEqual(await state(), ["2", false, false]);
    await show(5);
    assert.deepEqual(await state(), ["5", false, true]);
    await tab.locator("input").fill("3");
    await show(1);
    assert.deepEqual(await state(), ["3", false, false]);
  } finally {
    await browser.close();
  }
});
