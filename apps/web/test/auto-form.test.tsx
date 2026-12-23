import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

// The registry build already brings esbuild; this app has no other use for it.
const { build } = createRequire(new URL("../../../packages/registry/package.json", import.meta.url))("esbuild");

// Submits and resets come from the browser and React together, so this one needs a real page.
const skip = existsSync(chromium.executablePath()) ? false : "Chromium isn't installed";

const page = `
import * as React from "react";
import { createRoot } from "react-dom/client";
import { AutoForm } from "@/components/ui/auto-form";
window.log = [];
const wait = () => new Promise((done) => setTimeout(done, 300));
createRoot(document.getElementById("root")).render(
  <>
    <AutoForm delay={200} action={async (form) => { window.log.push("note " + form.get("note")); await wait(); }}>
      <input name="note" aria-label="Note" />
    </AutoForm>
    <form action={async () => { window.log.push("checkout"); }}><button>Checkout</button></form>
  </>,
);
`;

test(
  "auto form sends a waiting change before another form, and keeps what is typed while it sends",
  { skip },
  async () => {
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
      const note = tab.getByLabel("Note");

      await note.fill("Door");
      await tab.getByText("Checkout").click();
      await tab.waitForTimeout(800);
      assert.deepEqual(await tab.evaluate("window.log"), ["note Door", "checkout"]);

      await note.fill("Hello");
      await note.blur();
      await tab.waitForFunction("window.log.length === 3");
      await note.press("End");
      await note.pressSequentially("!");
      await tab.waitForTimeout(600);
      assert.equal(await note.inputValue(), "Hello!");
    } finally {
      await browser.close();
    }
  },
);
