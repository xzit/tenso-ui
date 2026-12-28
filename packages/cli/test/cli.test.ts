import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  buildTheme,
  encodePreset,
  encodeThemeId,
  parseTensoConfig,
  THEME_SCRIPT,
  type App,
  TOKEN_LAYER_ANCHOR,
  tokenLayerCss,
} from "@tenso-ui/core";
import { addCommand } from "../src/commands/add.js";
import { computeDiff } from "../src/commands/diff.js";
import { listCommand } from "../src/commands/list.js";
import { viewCommand } from "../src/commands/view.js";
import { initCommand } from "../src/commands/init.js";
import {
  applyFonts,
  themeCreateCommand,
  themeDiffCommand,
  themeOptionsCommand,
  themeUseCommand,
} from "../src/commands/theme.js";
import { loadConfig, saveConfig, tryAliasToFsPath } from "../src/config.js";
import { resolveTargetPath, writeItem } from "../src/installer.js";
import { diffLines, formatUnifiedDiff } from "../src/line-diff.js";
import { fetchRegistryIndex, fetchRegistryItem, REGISTRY_ENV, resolveRegistryUrl } from "../src/registry-client.js";
import { detectAliasPrefix, parseJsonc, readProjectPaths } from "../src/project-paths.js";

const registryDir = fileURLToPath(new URL("../../registry/dist/r/", import.meta.url));
const registryTemplate = pathToFileURL(registryDir).href + "{name}.json";

let cwd: string;

function project() {
  const dir = mkdtempSync(path.join(tmpdir(), "tenso-test-"));
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "demo" }));
  // "@/" at the project root, as a project with no src/ folder sets it.
  writeFileSync(path.join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths: { "@/*": ["./*"] } } }));
  return dir;
}

async function initProject(dir: string) {
  await initCommand(dir, { yes: true });
  const config = loadConfig(dir);
  saveConfig(dir, { ...config, registries: { "@tenso-ui": registryTemplate } });
}

async function captureLog(run: () => Promise<void>) {
  const original = console.log;
  const lines: string[] = [];
  console.log = (...args: unknown[]) => void lines.push(args.join(" "));
  try {
    await run();
  } finally {
    console.log = original;
  }
  return lines.join("\n");
}

before(() => {
  assert.ok(existsSync(registryDir), "build the registry first: pnpm build");
  cwd = project();
});

after(() => rmSync(cwd, { recursive: true, force: true }));

describe("init", () => {
  test("creates wireframe.json and the token layer", async () => {
    await initProject(cwd);
    const config = loadConfig(cwd);
    assert.equal(config.aliases.blocks, "@/components/blocks");
    assert.ok(readFileSync(path.join(cwd, "app/globals.css"), "utf-8").includes(TOKEN_LAYER_ANCHOR));
  });
});

describe("add", () => {
  test("installs a block with its primitives and resolves aliases", async () => {
    await addCommand(["hero-1"], cwd, { skipInstall: true });
    const hero = readFileSync(path.join(cwd, "components/blocks/hero-1.tsx"), "utf-8");
    assert.match(hero, /from "@\/components\/ui\/badge"/);
    assert.match(hero, /from "@\/lib\/utils"/);
    assert.doesNotMatch(hero, /\{\{/);
    for (const file of ["components/ui/badge.tsx", "components/ui/button.tsx", "lib/utils.ts"]) {
      assert.ok(existsSync(path.join(cwd, file)), `${file} should exist`);
    }
  });

  test("prints paths relative to the project, and the item count in the singular for one", async () => {
    const dir = project();
    await initProject(dir);
    const added = await captureLog(() => addCommand(["badge"], dir, { skipInstall: true }));
    assert.match(added, /badge → components\/ui\/badge\.tsx/);
    assert.ok(!added.includes(dir), "no absolute paths");
    const again = await captureLog(() => addCommand(["badge"], dir, { skipInstall: true }));
    assert.match(again, /badge → components\/ui\/badge\.tsx already exists/);
    const [first] = JSON.parse(readFileSync(path.join(registryDir, "index.json"), "utf-8"));
    writeFileSync(path.join(dir, "index.json"), JSON.stringify([first]));
    const config = loadConfig(dir);
    const one = pathToFileURL(dir).href + "/{name}.json";
    saveConfig(dir, { ...config, registries: { ...config.registries, "@one": one } });
    assert.match(await captureLog(() => listCommand(dir, { registry: "@one" })), /\n1 item\. /);
    assert.match(await captureLog(() => listCommand(dir, { type: "ui" })), /\n\d+ items\. /);
    await assert.rejects(listCommand(dir, { type: "foo" }), /Unknown type "foo"\. Use one of: ui, block, lib/);
    rmSync(dir, { recursive: true, force: true });
  });

  test("respects custom aliases", async () => {
    const dir = project();
    await initProject(dir);
    const config = loadConfig(dir);
    saveConfig(dir, { ...config, aliases: { ...config.aliases, ui: "@/ui", blocks: "@/sections" } });
    await addCommand(["newsletter-1"], dir, { skipInstall: true });
    assert.ok(existsSync(path.join(dir, "sections/newsletter-1.tsx")));
    assert.match(readFileSync(path.join(dir, "sections/newsletter-1.tsx"), "utf-8"), /from "@\/ui\/input"/);
    rmSync(dir, { recursive: true, force: true });
  });
});

describe("dry runs and colors", () => {
  test("add --dry-run marks the files already in the project", async () => {
    const dir = project();
    await initProject(dir);
    await captureLog(() => addCommand(["badge"], dir, { skipInstall: true }));
    const kept = await captureLog(() => addCommand(["badge", "card"], dir, { dryRun: true }));
    assert.match(kept, /→ components\/ui\/badge\.tsx \(exists, kept\)/);
    assert.match(kept, /→ components\/ui\/card\.tsx\n/, "a new file has no note");
    const replaced = await captureLog(() => addCommand(["badge"], dir, { dryRun: true, overwrite: true }));
    assert.match(replaced, /→ components\/ui\/badge\.tsx \(exists, would be replaced\)/);
    rmSync(dir, { recursive: true, force: true });
  });

  test("colors follow the terminal, not a --color option in argv", async () => {
    const { colorSupport } = await import("../src/colors.js");
    assert.equal(colorSupport({ isTTY: false }, {}, "darwin"), false);
    assert.equal(colorSupport({ isTTY: true }, {}, "darwin"), true);
    assert.equal(colorSupport({ isTTY: true }, { TERM: "dumb" }, "darwin"), false);
    assert.equal(colorSupport({ isTTY: false }, { FORCE_COLOR: "1" }, "darwin"), true);
    assert.equal(colorSupport({ isTTY: true }, { NO_COLOR: "1" }, "darwin"), false);
  });

  test("the built CLI prints no escape codes when piped, even with --color", () => {
    const cli = fileURLToPath(new URL("../dist/index.js", import.meta.url));
    const env = { ...process.env, FORCE_COLOR: "", CI: "", NO_COLOR: "" };
    const theme = spawnSync(process.execPath, [cli, "theme", "create", "--color", "blue", "--print"], { env });
    assert.equal(theme.status, 0);
    assert.doesNotMatch(theme.stdout.toString(), /\x1b\[/);
    const error = spawnSync(process.execPath, [cli, "preset", "NOPE"], { env });
    assert.equal(error.status, 1);
    assert.match(error.stderr.toString(), /✗ "NOPE" isn't a valid preset code/);
    assert.doesNotMatch(error.stderr.toString(), /\x1b\[/);
  });

  test("the layout is its own command: add layout <code>, and add page takes no --layout or --theme", () => {
    const cli = fileURLToPath(new URL("../dist/index.js", import.meta.url));
    const usage = spawnSync(process.execPath, [cli, "add", "layout"]);
    assert.equal(usage.status, 1);
    assert.match(usage.stderr.toString(), /Usage: tenso add layout <code>/);
    for (const flag of [
      ["--layout", "KA5YQe"],
      ["--theme", "x"],
    ]) {
      const result = spawnSync(process.execPath, [cli, "add", "page", "/", "j9wepu", ...flag]);
      assert.equal(result.status, 1, flag[0]);
      assert.match(result.stderr.toString(), new RegExp(`unknown option '${flag[0]}'`));
    }
  });
});

describe("init and Tailwind CSS", () => {
  test("warns when the global CSS doesn't load Tailwind CSS v4", async () => {
    const { importsTailwindV4 } = await import("../src/commands/init.js");
    assert.equal(importsTailwindV4('@import "tailwindcss";'), true);
    assert.equal(importsTailwindV4("@import 'tailwindcss' source(\"../src\");"), true);
    assert.equal(importsTailwindV4('@import "tailwindcss/preflight" layer(base);'), true);
    assert.equal(importsTailwindV4("@tailwind base;\n@tailwind utilities;"), false);
    assert.equal(importsTailwindV4(":root { color: red; }"), false);

    const without = project();
    mkdirSync(path.join(without, "app"));
    writeFileSync(path.join(without, "app/globals.css"), ":root { color: red; }\n");
    assert.match(await captureLog(() => initCommand(without, { yes: true })), /⚠ app\/globals\.css doesn't import/);

    const v3 = project();
    mkdirSync(path.join(v3, "app"));
    writeFileSync(path.join(v3, "app/globals.css"), "@tailwind base;\n");
    assert.match(await captureLog(() => initCommand(v3, { yes: true })), /uses Tailwind CSS v3/);

    const ok = project();
    mkdirSync(path.join(ok, "app"));
    writeFileSync(path.join(ok, "app/globals.css"), '@import "tailwindcss";\n');
    assert.doesNotMatch(await captureLog(() => initCommand(ok, { yes: true })), /doesn't import|uses Tailwind CSS v3/);
    for (const dir of [without, v3, ok]) rmSync(dir, { recursive: true, force: true });
  });
});

describe("init without a terminal", () => {
  test("fails with a clear message instead of a prompt nobody can answer", async () => {
    const dir = project();
    const isTTY = process.stdin.isTTY;
    process.stdin.isTTY = false;
    try {
      await assert.rejects(initCommand(dir), /needs a terminal.*(tenso|tenso-ui) init --yes/);
      assert.equal(existsSync(path.join(dir, "wireframe.json")), false);
    } finally {
      process.stdin.isTTY = isTTY;
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("src directory", () => {
  test("init and add follow the tsconfig paths into src/", async () => {
    const dir = project();
    mkdirSync(path.join(dir, "src/app"), { recursive: true });
    writeFileSync(
      path.join(dir, "tsconfig.json"),
      `{
  // create-next-app --src-dir
  "compilerOptions": {
    "strict": true,
    "paths": { "@/*": ["./src/*"], },
  },
}`,
    );
    await initProject(dir);
    const config = loadConfig(dir);
    assert.equal(config.tailwind.css, "src/app/globals.css");
    assert.equal(config.aliases.ui, "@/components/ui");
    await addCommand(["hero-1"], dir, { skipInstall: true });
    for (const file of ["src/components/blocks/hero-1.tsx", "src/components/ui/button.tsx", "src/lib/utils.ts"]) {
      assert.ok(existsSync(path.join(dir, file)), `${file} should exist`);
    }
    assert.equal(existsSync(path.join(dir, "components")), false);
    assert.match(
      readFileSync(path.join(dir, "src/components/blocks/hero-1.tsx"), "utf-8"),
      /from "@\/components\/ui\/badge"/,
    );
    rmSync(dir, { recursive: true, force: true });
  });

  test("uses the project's own alias prefix, extends and references", async () => {
    const dir = project();
    writeFileSync(
      path.join(dir, "tsconfig.base.json"),
      JSON.stringify({ compilerOptions: { baseUrl: ".", paths: { "~/*": ["app/*"] } } }),
    );
    writeFileSync(path.join(dir, "tsconfig.json"), JSON.stringify({ extends: "./tsconfig.base.json" }));
    assert.deepEqual(detectAliasPrefix(dir), { prefix: "~/", dir: path.join(dir, "app") });
    await initProject(dir);
    assert.equal(loadConfig(dir).aliases.utils, "~/lib/utils");
    assert.ok(
      resolveTargetPath("{{ui}}/button.tsx", loadConfig(dir), dir).endsWith(
        path.join("app", "components", "ui", "button.tsx"),
      ),
    );

    const vite = project();
    writeFileSync(
      path.join(vite, "tsconfig.json"),
      JSON.stringify({ files: [], references: [{ path: "./tsconfig.app.json" }] }),
    );
    writeFileSync(
      path.join(vite, "tsconfig.app.json"),
      JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }),
    );
    assert.equal(readProjectPaths(vite).source, "tsconfig.app.json");
    assert.deepEqual(detectAliasPrefix(vite), { prefix: "@/", dir: path.join(vite, "src") });
    rmSync(dir, { recursive: true, force: true });
    rmSync(vite, { recursive: true, force: true });
  });

  test("parses tsconfig comments without touching strings", () => {
    assert.deepEqual(parseJsonc('{ "a": "http://x/*y*/", /* c */ "b": [1,], }'), { a: "http://x/*y*/", b: [1] });
  });
});

describe("init run again", () => {
  test("repairs a CSS file that is gone or lost the token layer, and otherwise does nothing", async () => {
    const dir = project();
    try {
      await initCommand(dir, { yes: true });
      const css = path.join(dir, "app/globals.css");
      assert.match(await captureLog(() => initCommand(dir, { yes: true })), /has the token layer\. Nothing to do/);
      // The checks run again, so a second run shows whether a fix took.
      writeFileSync(css, readFileSync(css, "utf-8").replace('@import "tailwindcss";', ""));
      assert.match(await captureLog(() => initCommand(dir, { yes: true })), /doesn't import Tailwind CSS/);

      rmSync(css);
      await captureLog(() => initCommand(dir, { yes: true }));
      assert.ok(readFileSync(css, "utf-8").includes(TOKEN_LAYER_ANCHOR), "the deleted file comes back");

      writeFileSync(css, '@import "tailwindcss";\n\nbody { margin: 0; }\n');
      assert.match(await captureLog(() => initCommand(dir, { yes: true })), /Adding the token layer/);
      const repaired = readFileSync(css, "utf-8");
      assert.ok(repaired.startsWith('@import "tailwindcss";\n\nbody { margin: 0; }'), "the user's CSS stays");
      assert.ok(repaired.includes(TOKEN_LAYER_ANCHOR));
      await themeUseCommand("wFftJHnx3L", dir, { install: false });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("init and missing packages", () => {
  test("an Astro project gets native components, or React ones when it has React or asks for them", async () => {
    const cases: [dependencies: object, ui: string | undefined, expected: string, missing: RegExp][] = [
      [{ astro: "7" }, undefined, "astro", /has no tailwindcss,[\s\S]*astro add tailwind/],
      [{ astro: "7", react: "19" }, undefined, "react", /has no @astrojs\/react, tailwindcss/],
      [{ astro: "7", react: "19" }, "astro", "astro", /has no tailwindcss,/],
    ];
    for (const [dependencies, ui, expected, missing] of cases) {
      const dir = project();
      writeFileSync(path.join(dir, "package.json"), JSON.stringify({ dependencies }));
      const output = await captureLog(() => initCommand(dir, { yes: true, ui }));
      assert.equal(loadConfig(dir).ui, expected);
      assert.match(output, missing);
      rmSync(dir, { recursive: true, force: true });
    }
    const dir = project();
    writeFileSync(path.join(dir, "package.json"), JSON.stringify({ dependencies: { next: "16", react: "19" } }));
    await assert.rejects(() => initCommand(dir, { yes: true, ui: "astro" }), /needs an Astro project/);
    await assert.rejects(() => initCommand(dir, { yes: true, ui: "vue" }), /Unknown ui "vue"/);
    rmSync(dir, { recursive: true, force: true });
  });

  test("names what an Astro project lacks to build the React components, with the astro add command", async () => {
    const dir = project();
    try {
      writeFileSync(path.join(dir, "package.json"), JSON.stringify({ dependencies: { astro: "5" } }));
      const output = await captureLog(() => initCommand(dir, { yes: true, ui: "react" }));
      assert.match(output, /package\.json has no react, @astrojs\/react, tailwindcss/);
      assert.match(output, /Add them with: \S+ astro add react tailwind/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("says nothing when React and Tailwind are installed", async () => {
    const dir = project();
    try {
      const dependencies = { next: "16", react: "19", tailwindcss: "4" };
      writeFileSync(path.join(dir, "package.json"), JSON.stringify({ dependencies }));
      assert.doesNotMatch(await captureLog(() => initCommand(dir, { yes: true })), /package\.json has no/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("broken wireframe.json", () => {
  test("names the file and what is wrong", () => {
    const dir = project();
    try {
      writeFileSync(path.join(dir, "wireframe.json"), '{ "ui": "react", ');
      assert.throws(() => loadConfig(dir), /wireframe\.json isn't valid JSON .*delete it and run/);
      writeFileSync(path.join(dir, "wireframe.json"), JSON.stringify({ tailwind: {} }));
      assert.throws(() => loadConfig(dir), /wireframe\.json has invalid settings: .*tailwind\.css/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("registry network errors", () => {
  test("say which URL failed and why, instead of fetch failed or invalid JSON", async () => {
    const config = loadConfig(cwd);
    const server = createServer((req, res) => {
      if (req.url?.startsWith("/r/")) {
        res.writeHead(302, { location: "/home" }).end();
      } else {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end("<!DOCTYPE html><html></html>");
      }
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    try {
      process.env[REGISTRY_ENV] = `http://127.0.0.1:${port}/r/{name}.json`;
      await assert.rejects(
        fetchRegistryItem("button", config),
        /redirected to http:\/\/127\.0\.0\.1:\d+\/home, which returned an HTML page/,
      );
    } finally {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
    // A port that was just freed, which nothing listens on.
    const probe = createServer();
    await new Promise<void>((resolve) => probe.listen(0, "127.0.0.1", resolve));
    const free = (probe.address() as AddressInfo).port;
    await new Promise((resolve) => probe.close(resolve));
    try {
      process.env[REGISTRY_ENV] = `http://127.0.0.1:${free}/r/{name}.json`;
      await assert.rejects(
        fetchRegistryItem("button", config),
        /Couldn't reach http:\/\/127\.0\.0\.1:\d+\/r\/button\.json \(ECONNREFUSED\)/,
      );
    } finally {
      delete process.env[REGISTRY_ENV];
    }
  });
});

describe("registry override", () => {
  test("TENSO_REGISTRY_URL replaces the default registry", () => {
    const config = loadConfig(cwd);
    process.env[REGISTRY_ENV] = "http://localhost:3000/r/{name}.json";
    try {
      assert.equal(resolveRegistryUrl("button", config), "http://localhost:3000/r/button.json");
      assert.match(
        resolveRegistryUrl("@acme/x", {
          ...config,
          registries: { ...config.registries, "@acme": "https://acme.dev/{name}.json" },
        }),
        /acme\.dev/,
      );
    } finally {
      delete process.env[REGISTRY_ENV];
    }
    assert.equal(
      parseTensoConfig({ tailwind: { css: "a.css" }, aliases: { components: "@/c", ui: "@/u", utils: "@/l" } })
        .registries["@tenso-ui"],
      "https://ui.tenso.co/r/{name}.json",
    );
  });

  test("reads a config that still has the removed Tailwind fields and drops them", () => {
    const config = parseTensoConfig({
      tailwind: { css: "a.css", config: "", baseColor: "neutral", cssVariables: true, prefix: "" },
      aliases: { components: "@/c", ui: "@/u", utils: "@/l" },
    });
    assert.deepEqual(config.tailwind, { css: "a.css" });
  });
});

describe("add --yes", () => {
  test("fails instead of prompting when no items are given", async () => {
    await assert.rejects(() => addCommand([], cwd, { yes: true }), /Specify at least one item/);
  });
});

describe("view", () => {
  test("prints items as JSON with aliases resolved for the project", async () => {
    const output = await captureLog(() => viewCommand(["pricing-1"], cwd, { json: true }));
    const [item] = JSON.parse(output);
    assert.equal(item.name, "pricing-1");
    assert.equal(item.preview, "https://ui.tenso.co/preview/pricing-1");
    assert.ok(item.registryDependencies.includes("card"));
    assert.match(item.files[0].content, /from "@\/components\/ui\/card"/);
    assert.doesNotMatch(item.files[0].content, /\{\{/);
  });
});

describe("diff", () => {
  test("reports unchanged, changed and missing files", async () => {
    const dir = project();
    await initProject(dir);
    await addCommand(["newsletter-1"], dir, { skipInstall: true });

    let result = await computeDiff([], dir);
    assert.ok(result.files.length > 0);
    assert.ok(result.files.every((file) => file.status === "unchanged"));
    assert.ok(!result.files.some((file) => file.item === "hero-1"), "items not in the project are left out");

    const button = path.join(dir, "components/ui/button.tsx");
    writeFileSync(button, readFileSync(button, "utf-8").replace("rounded-control", "rounded-full"));
    rmSync(path.join(dir, "components/ui/input.tsx"));

    result = await computeDiff(["button", "input"], dir);
    const byItem = Object.fromEntries(result.files.map((file) => [file.item, file]));
    assert.equal(byItem.button.status, "changed");
    assert.match(byItem.button.diff, /^-.*rounded-full/m);
    assert.match(byItem.button.diff, /^\+.*rounded-control/m);
    assert.equal(byItem.input.status, "missing");
    rmSync(dir, { recursive: true, force: true });
  });

  test("line diff keeps context and line numbers", () => {
    const before = ["a", "b", "c", "d", "e"].join("\n");
    const after = ["a", "b", "x", "d", "e"].join("\n");
    assert.equal(formatUnifiedDiff(diffLines(before, after), 1), "@@ -2,3 +2,3 @@\n b\n-c\n+x\n d");
    assert.equal(formatUnifiedDiff(diffLines(before, before)), "");
  });
});

describe("items with files for several component languages", () => {
  test("add warns about a file that takes the import of a component folder", async () => {
    const dir = project();
    await initProject(dir);
    saveConfig(dir, { ...loadConfig(dir), ui: "astro" });
    const ui = path.join(dir, "components/ui");
    assert.doesNotMatch(await captureLog(() => addCommand(["button"], dir, { dryRun: true })), /same import/);

    mkdirSync(ui, { recursive: true });
    writeFileSync(path.join(ui, "button.tsx"), "mine");
    for (const opts of [{ dryRun: true }, { skipInstall: true }]) {
      const output = await captureLog(() => addCommand(["button"], dir, opts));
      assert.match(output, /components\/ui\/button\.tsx has the same import/);
    }
    assert.equal(readFileSync(path.join(ui, "button.tsx"), "utf8"), "mine");
  });

  test("add, view and diff only read the project's own", async () => {
    const dir = project();
    await initProject(dir);
    const registry = path.join(dir, "registry");
    mkdirSync(registry);
    const item = {
      name: "box",
      type: "registry:ui",
      ui: ["react", "astro"],
      files: [
        { path: "box.tsx", content: "react", target: "{{ui}}/box.tsx", ui: "react" },
        { path: "box.astro", content: "astro", target: "{{ui}}/box.astro", ui: "astro" },
        { path: "box.ts", content: "shared", target: "{{ui}}/box.ts" },
      ],
    };
    writeFileSync(path.join(registry, "box.json"), JSON.stringify(item));
    writeFileSync(path.join(registry, "index.json"), JSON.stringify([{ ...item, files: undefined }]));
    const config = { ...loadConfig(dir), registries: { "@tenso-ui": pathToFileURL(registry).href + "/{name}.json" } };
    saveConfig(dir, config);

    await addCommand(["box"], dir, { skipInstall: true });
    assert.ok(!existsSync(path.join(dir, "components/ui/box.astro")));

    const [viewed] = JSON.parse(await captureLog(() => viewCommand(["box"], dir, { json: true })));
    assert.deepEqual(
      viewed.files.map((file: { content: string }) => file.content),
      ["react", "shared"],
    );

    for (const names of [["box"], []]) {
      const { files } = await computeDiff(names, dir);
      assert.deepEqual(
        files.map((file) => [file.target, file.status]),
        [
          ["{{ui}}/box.tsx", "unchanged"],
          ["{{ui}}/box.ts", "unchanged"],
        ],
      );
    }
    rmSync(dir, { recursive: true, force: true });
  });
});

describe("safety", () => {
  test("refuses targets outside the project", () => {
    const config = loadConfig(cwd);
    assert.throws(() => resolveTargetPath("{{ui}}/../../../evil.tsx", config, cwd), /outside the project/);
    assert.throws(() => resolveTargetPath("/etc/evil", config, cwd), /outside the project/);
    assert.throws(
      () =>
        writeItem(
          {
            name: "evil",
            type: "registry:ui",
            version: "0.1.0",
            pro: false,
            ui: ["react"],
            dependencies: [],
            registryDependencies: [],
            files: [
              { path: "ok.tsx", content: "ok", target: "{{ui}}/ok.tsx" },
              { path: "evil.tsx", content: "evil", target: "../evil.tsx" },
            ],
          },
          config,
          cwd,
        ),
      /outside the project/,
    );
    assert.equal(existsSync(path.join(cwd, "components/ui/ok.tsx")), false);
  });

  test("an alias that resolves to no folder of the project fails before writing anything", async () => {
    const dir = project();
    await initProject(dir);
    const config = loadConfig(dir);
    // A monorepo alias to another package: guessing would write into ./@acme/ui/components.
    saveConfig(dir, { ...config, aliases: { ...config.aliases, ui: "@acme/ui/components" } });
    await assert.rejects(
      captureLog(() => addCommand(["hero-1"], dir, { skipInstall: true })),
      /"@acme\/ui\/components".*run tenso inside that package/,
    );
    assert.equal(existsSync(path.join(dir, "@acme")), false);
    assert.equal(existsSync(path.join(dir, "components/blocks/hero-1.tsx")), false);

    for (const alias of ["#components", "~/components"]) assert.equal(tryAliasToFsPath(alias, dir), null);
    assert.equal(tryAliasToFsPath("@/components/ui", dir), "components/ui");
    rmSync(dir, { recursive: true, force: true });
  });

  test("a plain path alias with no paths entry fails before writing, since its imports wouldn't resolve", async () => {
    const dir = project();
    await initProject(dir);
    const config = loadConfig(dir);
    saveConfig(dir, { ...config, aliases: { ...config.aliases, ui: "components/ui" } });
    for (const alias of ["components/ui", "./src/ui"]) assert.equal(tryAliasToFsPath(alias, dir), null);
    await assert.rejects(
      captureLog(() => addCommand(["badge"], dir, { skipInstall: true })),
      /"components\/ui" isn't in the "paths".*Use an alias such as "@\/components\/ui".*Nothing was written/,
    );
    assert.equal(existsSync(path.join(dir, "components/ui/badge.tsx")), false);
    rmSync(dir, { recursive: true, force: true });
  });

  test("ignores the removed workspace field of older configs", () => {
    const config = parseTensoConfig({
      tailwind: { css: "a.css" },
      aliases: { components: "@/c", ui: "@/u", utils: "@/l" },
      workspace: { role: "app", packagePath: "../../packages/ui" },
    });
    assert.equal("workspace" in config, false);
  });

  test("rejects item names that aren't kebab-case", () => {
    const config = parseTensoConfig({
      tailwind: { css: "a.css" },
      aliases: { components: "@/c", ui: "@/u", utils: "@/l" },
    });
    assert.throws(() => resolveRegistryUrl("../secret", config), /valid item name/);
  });
});

describe("list", () => {
  test("reads the registry index", async () => {
    const index = await fetchRegistryIndex(loadConfig(cwd));
    assert.ok(index.some((entry) => entry.name === "blog-post-1" && entry.type === "registry:block"));
    for (const entry of index) {
      assert.deepEqual(entry.dependencies, entry.name === "utils" ? ["cn"] : []);
    }
  });
});

describe("theme create", () => {
  async function captured(run: () => Promise<void>) {
    const original = console.log;
    const lines: string[] = [];
    console.log = (...args: unknown[]) => void lines.push(args.join(" "));
    try {
      await run();
    } finally {
      console.log = original;
    }
    return lines.join("\n");
  }

  test("--print --json builds the id from a style and overrides without touching the project", async () => {
    const { buildTheme, decodeThemeId } = await import("@tenso-ui/core");
    const dir = project();
    const output = await captured(() =>
      themeCreateCommand(dir, { style: "care", color: "none", radius: "full", print: true, json: true }),
    );
    const data = JSON.parse(output);
    assert.equal(data.id, buildTheme({ style: "Care", color: "none", radius: "full" }).id);
    const selection = decodeThemeId(data.id);
    assert.equal(selection.color, undefined);
    assert.equal(selection.radius, "full");
    assert.equal(selection.heading, "lora");
    assert.ok(data.url.endsWith(`?theme=${data.id}`));
    assert.ok(!existsSync(path.join(dir, "wireframe.json")));
  });

  test("applies the theme to the project like theme use", async () => {
    const { LIGHT_SELECTOR } = await import("@tenso-ui/core");
    const dir = project();
    writeFileSync(path.join(dir, "globals.css"), `@import "tailwindcss";\n\n${tokenLayerCss()}`);
    saveConfig(
      dir,
      parseTensoConfig({ tailwind: { css: "globals.css" }, aliases: { components: "@/c", ui: "@/u", utils: "@/l" } }),
    );
    const output = await captured(() =>
      themeCreateCommand(dir, { base: "slate", color: "teal", heading: "fraunces", install: false, json: true }),
    );
    const data = JSON.parse(output);
    assert.equal(data.selection.heading, "fraunces");
    assert.equal("name" in data, false, "themes have no name: the id names them");
    const css = readFileSync(path.join(dir, "globals.css"), "utf-8");
    assert.ok(css.includes(LIGHT_SELECTOR));
    assert.ok(css.includes('@import "@fontsource-variable/fraunces"'));
  });

  test("--css prints the CSS of a custom theme color without touching the project", async () => {
    const dir = project();
    const output = await captured(() => themeCreateCommand(dir, { color: "#6e56cf", css: true }));
    assert.match(output, /@layer base \{/);
    assert.match(output, /--primary-9: #6e56cf;/);
    assert.ok(!existsSync(path.join(dir, "wireframe.json")));
    const data = JSON.parse(await captured(() => themeCreateCommand(dir, { color: "#6e56cf", css: true, json: true })));
    assert.deepEqual(Object.keys(data), ["id", "selection", "url", "css"], "same fields as the MCP get_theme_css tool");
    assert.equal(data.selection.color, "#6e56cf");
    await assert.rejects(themeCreateCommand(project(), { color: "#12", print: true }), /Unknown theme color "#12"/);
  });

  test("lists every pick of the applied theme, defaults marked, instead of the variables", async () => {
    const dir = project();
    await initProject(dir);
    const output = await captured(() =>
      themeCreateCommand(dir, { style: "terminal", radius: "large", install: false }),
    );
    const lines = output.split("\n");
    const id = buildTheme({ style: "terminal", radius: "large" }).id;
    assert.ok(lines.some((line) => line.includes(`✓ Applied theme ${id} to`)));
    const row = (label: string) => lines.find((line) => line.trimStart().startsWith(`${label} `))?.trim();
    assert.match(row("Style")!, /^Style\s+Terminal$/);
    assert.match(row("Theme color")!, /^Theme color\s+Amber$/);
    assert.match(row("Heading font")!, /^Heading font\s+JetBrains Mono$/);
    assert.match(row("Radius")!, /^Radius\s+Large$/);
    assert.match(row("Shadow")!, /^Shadow\s+None\s+default$/);
    assert.equal(lines.filter((line) => /^\s{2}[A-Z][a-z]+( [a-z]+)?\s{2,}/.test(line)).length, 11, "style + 10 picks");
    assert.doesNotMatch(output, /--gray-1:/, "the variables are for theme diff");
    assert.match(output, /Edit it on \/themes: https:\/\/ui\.tenso\.co\/themes\?theme=/);

    const plain = await captured(() => themeUseCommand("wFftJHnx3L", dir, { install: false }));
    assert.doesNotMatch(plain, /Style/);
    assert.match(plain, /Base color\s+Auto \(Gray\)\s+default/);
    assert.match(await captured(() => themeDiffCommand("wFftJHnx3L", dir)), /Diff against theme wFftJHnx3L/);
  });

  test("unknown values list the valid ones", async () => {
    await assert.rejects(themeCreateCommand(project(), { radius: "huge", print: true }), /Unknown radius "huge"/);
    await assert.rejects(themeCreateCommand(project(), { style: "nope", print: true }), /Unknown style "nope"/);
  });

  test("theme options lists styles and values, and --json matches the catalog", async () => {
    const { FONTS, THEME_STYLES } = await import("@tenso-ui/core");
    const data = JSON.parse(await captured(() => themeOptionsCommand({ json: true })));
    assert.equal(data.fonts.length, FONTS.length);
    assert.deepEqual(
      data.styles.map((style: { name: string }) => style.name),
      THEME_STYLES.map((style) => style.name),
    );
    const text = await captured(() => themeOptionsCommand({}));
    assert.match(text, /--radius medium, none, small, large, full/);
    assert.match(text, /Defaults: base auto, body inter, radius medium/);
  });
});

describe("theme use", () => {
  test("light and dark sections share the token blocks, so a theme sets each value once", async () => {
    const { DARK_SELECTOR, LIGHT_SELECTOR } = await import("@tenso-ui/core");
    const dir = project();
    writeFileSync(path.join(dir, "globals.css"), `@import "tailwindcss";\n\n${tokenLayerCss()}`);
    saveConfig(
      dir,
      parseTensoConfig({ tailwind: { css: "globals.css" }, aliases: { components: "@/c", ui: "@/u", utils: "@/l" } }),
    );
    await themeUseCommand(
      encodeThemeId({ base: "sand", color: "blue", radius: "medium", shadow: "small", body: "inter" }),
      dir,
      {
        install: false,
      },
    );
    const css = readFileSync(path.join(dir, "globals.css"), "utf-8");
    const block = (selector: string) => {
      const start = css.indexOf(`${selector} {`);
      assert.ok(start >= 0, selector);
      return css.slice(start, css.indexOf("}", start));
    };
    // The theme's values land in the blocks that `light` and `dark` sections also read.
    assert.match(block(DARK_SELECTOR), /--page: var\(--gray-1\);/);
    assert.match(block(LIGHT_SELECTOR), /--page: oklch\(1 0 0\);/);
    // Roles aren't written in the blocks: they read the sources where they are used.
    assert.doesNotMatch(block(DARK_SELECTOR), /--background:/);
    assert.equal(css.split(`${DARK_SELECTOR} {`).length, 2, "one dark block");
    // The blocks keep their plain properties, and the shadow resolves its color in each mode.
    assert.match(block(DARK_SELECTOR), /color-scheme: dark;\n\s*color: var\(--foreground, var\(--gray-12\)\);/);
    assert.match(block(DARK_SELECTOR), /--surface-shadow: 0 1px 3px 0 var\(--shadow-color\)/);
    // Every color utility reads its chain where it is used, so a section can set a role or a source.
    assert.match(css, /--color-border: var\(--border, var\(--gray-border, var\(--gray-6\)\)\);/);
    assert.doesNotMatch(css, /tone/);
    rmSync(dir, { recursive: true, force: true });
  });

  test("edits the tenso/ui token layer, not an earlier :root", async () => {
    const { SCALES } = await import("@tenso-ui/core");
    const dir = project();
    writeFileSync(path.join(dir, "globals.css"), `:root {\n  --primary: red;\n}\n\n${tokenLayerCss()}`);
    saveConfig(
      dir,
      parseTensoConfig({ tailwind: { css: "globals.css" }, aliases: { components: "@/c", ui: "@/u", utils: "@/l" } }),
    );
    await themeUseCommand(encodeThemeId({ base: "gray", color: "blue", radius: "medium", body: "inter" }), dir, {
      install: false,
    });
    const updated = readFileSync(path.join(dir, "globals.css"), "utf-8");
    assert.match(updated, /^\/\* tenso\/ui fonts \*\/[^]*?\*\/\n:root \{\n  --primary: red;/);
    const layer = updated.slice(updated.indexOf(TOKEN_LAYER_ANCHOR));
    assert.ok(layer.includes(`--primary-9: ${SCALES.blue!.light[8]};`));
    assert.match(layer, /--primary-contrast: oklch\(1 0 0\);/);
    rmSync(dir, { recursive: true, force: true });
  });

  test("imports the theme's Fontsource fonts after the leading @import lines", async () => {
    const dir = project();
    writeFileSync(path.join(dir, "globals.css"), `@import "tailwindcss";\n\n${tokenLayerCss()}`);
    saveConfig(
      dir,
      parseTensoConfig({ tailwind: { css: "globals.css" }, aliases: { components: "@/c", ui: "@/u", utils: "@/l" } }),
    );
    const id = (heading: string, body: string) => encodeThemeId({ base: "gray", radius: "medium", body, heading });

    await themeUseCommand(id("space-grotesk", "manrope"), dir, { install: false });
    let css = readFileSync(path.join(dir, "globals.css"), "utf-8");
    assert.match(
      css,
      /^@import "tailwindcss";\n\/\* tenso\/ui fonts \*\/\n@import "@fontsource-variable\/space-grotesk";\n@import "@fontsource-variable\/manrope";\n\/\* end tenso\/ui fonts \*\/\n/,
    );
    assert.match(css, /--font-heading: "Space Grotesk Variable"/);

    // Re-applying another theme replaces the block instead of adding a second one.
    await themeUseCommand(id("inter", "inter"), dir, { install: false });
    css = readFileSync(path.join(dir, "globals.css"), "utf-8");
    assert.equal(css.match(/\/\* tenso\/ui fonts \*\//g)?.length, 1);
    assert.match(css, /@import "@fontsource-variable\/inter";/);
    assert.doesNotMatch(css, /manrope/);
    rmSync(dir, { recursive: true, force: true });
  });

  test("the full radius keeps large's corners and makes controls pills", async () => {
    const { themeFromSelection, decodeThemeId, DEFAULT_THEME } = await import("@tenso-ui/core");
    const full = themeFromSelection({ ...DEFAULT_THEME, radius: "full" });
    const large = themeFromSelection({ ...DEFAULT_THEME, radius: "large" });
    assert.equal(full.light["radius-full"], "9999px");
    assert.equal(large.light["radius-full"], "0px");
    assert.equal(full.light["radius-factor"], large.light["radius-factor"]);
    assert.deepEqual(decodeThemeId(full.id), { ...DEFAULT_THEME, radius: "full" });
    assert.equal(themeFromSelection(DEFAULT_THEME).light["radius-factor"], "1");
    assert.match(
      tokenLayerCss(),
      /--radius-control: max\(calc\(0\.375rem \* var\(--radius-factor\)\), var\(--radius-full\)\);/,
    );
    assert.match(tokenLayerCss(), /--radius-lg: calc\(0\.5rem \* var\(--radius-factor\)\);/);
  });

  test("the shadow option writes --surface-shadow and defaults to none", async () => {
    const { themeFromSelection, decodeThemeId, SHADOWS } = await import("@tenso-ui/core");
    const theme = themeFromSelection({ base: "gray", body: "inter", radius: "medium", shadow: "medium" });
    assert.equal(theme.light["surface-shadow"], SHADOWS[2]!.value);
    assert.deepEqual(decodeThemeId(theme.id), { base: "gray", body: "inter", radius: "medium", shadow: "medium" });
    const large = themeFromSelection({ base: "gray", body: "inter", radius: "medium", headingScale: "large" });
    assert.equal(large.light["heading-scale"], "1.15");
    assert.deepEqual(decodeThemeId(large.id), {
      base: "gray",
      body: "inter",
      radius: "medium",
      headingScale: "large",
    });
    assert.equal(
      themeFromSelection({ base: "gray", body: "inter", radius: "medium" }).light["surface-shadow"],
      "0 0 #0000",
    );
  });

  test("the border width is a token, not a theme option, and drives Tailwind's default border width", async () => {
    const { themeFromSelection, DEFAULT_THEME, BASE_COLORS } = await import("@tenso-ui/core");
    // Themes never write it, so a width set in globals.css survives `tenso theme use`.
    assert.ok(!("border-width" in themeFromSelection(DEFAULT_THEME).light));
    assert.match(tokenLayerCss(), /--border-width: 1px;/);
    assert.match(tokenLayerCss(), /--default-border-width: var\(--border-width\);/);
    // With no lines, fields and outline buttons still draw one (--border-width-control).
    assert.match(tokenLayerCss(), /--border-width-control: max\(1px, var\(--border-width\)\);/);
    // cn() reads an unknown border-* name as a color, so the width is an arbitrary value it keeps.
    for (const name of ["input", "select", "textarea", "checkbox", "button"]) {
      const item = JSON.parse(readFileSync(path.join(registryDir, `${name}.json`), "utf8"));
      const source = item.files.map((file: { content: string }) => file.content).join("\n");
      assert.match(source, /border-\(length:--border-width-control\)/, name);
      assert.doesNotMatch(source, /\bborder-control\b/, name);
    }
    // Fields use --input, the Radix step for interactive borders, one step above --border,
    // in alpha as Radix Themes' surface fields do, so it blends with muted backgrounds.
    const layer = tokenLayerCss();
    assert.ok(layer.includes("--color-border: var(--border, var(--gray-border, var(--gray-6)));"));
    assert.ok(layer.includes("--color-input: var(--input, var(--gray-input, var(--gray-a7)));"));
    // Like Radix Themes' text fields: placeholders on gray alpha 10, no hover change.
    assert.ok(layer.includes("--color-placeholder: var(--placeholder, var(--gray-a10));"));
    assert.ok(!layer.includes("input-hover"));
    // Roles are optional variables, so the theme writes sources only.
    for (const base of BASE_COLORS) {
      const theme = themeFromSelection({ ...DEFAULT_THEME, base: base.id });
      for (const mode of [theme.light, theme.dark!])
        for (const role of ["border", "input", "placeholder"]) assert.equal(mode[role], undefined, base.id);
    }
  });

  test("the field style sets how much of --input fields use", async () => {
    const { themeFromSelection, decodeThemeId, encodeThemeId, DEFAULT_THEME, FIELD_STYLES } =
      await import("@tenso-ui/core");
    assert.deepEqual(
      FIELD_STYLES.map((o) => o.id),
      ["outline", "filled", "soft", "underline"],
    );
    assert.equal(encodeThemeId({ ...DEFAULT_THEME, fields: "outline" }), "wFftJHnx3L");
    for (const style of FIELD_STYLES) {
      const theme = themeFromSelection({ ...DEFAULT_THEME, fields: style.id });
      if (style.id !== "outline") assert.deepEqual(decodeThemeId(theme.id), { ...DEFAULT_THEME, fields: style.id });
      // Every style keeps a line or a fill, so a field never disappears.
      const lines = [theme.light["field-fill"], theme.light["field-edge"], theme.light["field-bottom"]];
      assert.ok(
        lines.some((amount) => amount !== "0%"),
        style.id,
      );
      // Only Underline has no fill; Filled keeps its border, so its fill is half as strong.
      const fill = { underline: "0%", filled: "50%" }[style.id] ?? "100%";
      assert.equal(theme.light["field-fill"], fill, style.id);
    }
    // Outline fills with Radix's surface color (white, black in dark mode); Filled and Soft with gray alpha 3.
    const outline = themeFromSelection(DEFAULT_THEME);
    assert.equal(outline.light["field-fill-surface"], "100%");
    assert.equal(outline.light["field-fill-surface"], "100%");
    // The fill colors are the same in every theme, so the token layer writes them.
    const layer = tokenLayerCss();
    for (const token of [
      "--field-surface: oklch(1 0 0 / 0.85);",
      "--field-surface: oklch(0 0 0 / 0.25);",
      "--field: var(--gray-a3);",
    ])
      assert.ok(layer.includes(token), token);
    assert.equal(outline.light["field-surface"], undefined);
    assert.equal(themeFromSelection({ ...DEFAULT_THEME, fields: "soft" }).light["field-fill-surface"], "0%");
    const underline = themeFromSelection({ ...DEFAULT_THEME, fields: "underline" });
    assert.equal(underline.light["radius-field"], "0px");
    // The mix happens in each field, so a field that sets --input (invalid) recolors its own lines.
    const css = tokenLayerCss();
    assert.match(
      css,
      /--color-field: color-mix\(in oklab, color-mix\(in oklab, var\(--field-surface\) var\(--field-fill-surface\), var\(--field\)\) var\(--field-fill\), transparent\);/,
    );
    assert.match(
      css,
      /--color-field-bottom: color-mix\(in oklab, var\(--input, var\(--gray-input, var\(--gray-a7\)\)\) var\(--field-bottom\), transparent\);/,
    );
  });

  test("writes the shadow and heading tokens of the theme, never a card fill or border", async () => {
    const dir = project();
    writeFileSync(path.join(dir, "globals.css"), `@import "tailwindcss";\n\n${tokenLayerCss()}`);
    saveConfig(
      dir,
      parseTensoConfig({ tailwind: { css: "globals.css" }, aliases: { components: "@/c", ui: "@/u", utils: "@/l" } }),
    );
    await themeUseCommand("IxvXBt6VnKNAjS70V2qY", dir, { install: false });
    let css = readFileSync(path.join(dir, "globals.css"), "utf-8");
    // Blocks set their own fill and border.
    assert.doesNotMatch(css, /--surface-bg|--surface-border/);
    // No shadow picked: the theme writes none.
    assert.match(css, /--surface-shadow: 0 0 #0000;/);
    assert.match(css, /--heading-weight: 700;/);
    assert.match(css, /--heading-tracking: -0\.025em;/);
    // Back to the default id restores today's look.
    await themeUseCommand("wFftJHnx3L", dir, { install: false });
    css = readFileSync(path.join(dir, "globals.css"), "utf-8");
    assert.match(css, /--heading-weight: 600;/);
    assert.match(css, /--heading-tracking: normal;/);
    // A single-weight heading font from applyFonts keeps its one weight.
    applyFonts(dir, { heading: "instrument-serif" }, { install: false });
    assert.match(readFileSync(path.join(dir, "globals.css"), "utf-8"), /--heading-weight: 400;/);
    rmSync(dir, { recursive: true, force: true });
  });

  test("theme use names a mistyped id", async () => {
    const dir = project();
    writeFileSync(path.join(dir, "globals.css"), `@import "tailwindcss";\n\n${tokenLayerCss()}`);
    saveConfig(
      dir,
      parseTensoConfig({
        tailwind: { css: "globals.css" },
        aliases: { components: "@/c", ui: "@/u", utils: "@/l" },
      }),
    );
    await assert.rejects(themeUseCommand("abc123", dir, { install: false }), /"abc123" isn't a valid theme id/);
    rmSync(dir, { recursive: true, force: true });
  });

  test("applyFonts sets only the fonts and keeps the neutral colors", async () => {
    const dir = project();
    writeFileSync(path.join(dir, "globals.css"), `@import "tailwindcss";\n\n${tokenLayerCss()}`);
    saveConfig(
      dir,
      parseTensoConfig({ tailwind: { css: "globals.css" }, aliases: { components: "@/c", ui: "@/u", utils: "@/l" } }),
    );
    const before = readFileSync(path.join(dir, "globals.css"), "utf-8");
    applyFonts(dir, {}, { install: false });
    const css = readFileSync(path.join(dir, "globals.css"), "utf-8");
    assert.match(css, /@import "@fontsource-variable\/inter";/);
    assert.match(css, /--font-body: "Inter Variable"/);
    assert.equal(css.match(/--primary: [^;]+;/)?.[0], before.match(/--primary: [^;]+;/)?.[0]);
    rmSync(dir, { recursive: true, force: true });
  });

  test("every catalog font is a Fontsource package and pairings point at real fonts", async () => {
    const { FONTS, FONT_PAIRINGS, FONT_PACKAGE_PATTERN } = await import("@tenso-ui/core");
    for (const font of FONTS) assert.match(font.package, FONT_PACKAGE_PATTERN);
    const ids = new Set(FONTS.map((font) => font.id));
    for (const pairing of FONT_PAIRINGS) assert.ok(ids.has(pairing.heading) && ids.has(pairing.body), pairing.name);
  });

  test("the catalog keeps its options in their order (theme ids depend on it)", async () => {
    const { BASE_COLORS, THEME_COLORS, RADII, FONTS, SCALES, colorTokens } = await import("@tenso-ui/core");
    // Append-only: new options go at the end, never in between.
    assert.deepEqual(
      BASE_COLORS.map((c) => c.id),
      ["auto", "gray", "mauve", "slate", "sage", "olive", "sand"],
    );
    assert.deepEqual(
      THEME_COLORS.map((c) => c.id),
      [
        "gold",
        "bronze",
        "brown",
        "yellow",
        "amber",
        "orange",
        "tomato",
        "red",
        "ruby",
        "crimson",
        "pink",
        "plum",
        "purple",
        "violet",
        "iris",
        "indigo",
        "blue",
        "cyan",
        "teal",
        "jade",
        "green",
        "grass",
        "lime",
        "mint",
        "sky",
      ],
    );
    assert.deepEqual(
      RADII.map((r) => r.id),
      ["medium", "none", "small", "large", "full"],
    );
    const { HEADING_WEIGHTS, HEADING_TRACKINGS, HEADING_SCALES, SHADOWS } = await import("@tenso-ui/core");
    assert.deepEqual(
      HEADING_SCALES.map((o) => o.id),
      ["default", "compact", "large"],
    );
    assert.deepEqual(
      SHADOWS.map((o) => o.id),
      ["none", "small", "medium", "large"],
    );
    assert.deepEqual(
      HEADING_WEIGHTS.map((o) => o.id),
      ["semibold", "medium", "bold"],
    );
    assert.deepEqual(
      HEADING_TRACKINGS.map((o) => o.id),
      ["normal", "tight", "tighter"],
    );
    assert.deepEqual(FONTS.map((f) => f.id).slice(0, 3), ["geist", "inter", "work-sans"]);
    assert.equal(FONTS.length, 60);
    assert.equal(FONTS.at(-1)!.id, "fira-code");
    // Every scale a theme can use has 12 solid and 12 alpha steps in each mode.
    const scales = [
      ...BASE_COLORS.flatMap((base) => (base.scale ? [base.scale] : [])),
      ...THEME_COLORS.flatMap((color) => [color.id, color.gray]),
    ];
    for (const name of scales) {
      const scale = SCALES[name];
      assert.ok(scale, name);
      for (const steps of [scale.light, scale.lightAlpha, scale.dark, scale.darkAlpha])
        assert.equal(steps.length, 12, name);
    }
    // Light and dark always set the same tokens, with or without a theme color.
    for (const base of BASE_COLORS)
      for (const color of [undefined, ...THEME_COLORS]) {
        const tokens = colorTokens(base, color);
        assert.deepEqual(Object.keys(tokens.light).sort(), Object.keys(tokens.dark).sort(), base.id);
        assert.ok("page" in tokens.light, base.id);
      }
  });

  test("the init token layer uses the Auto base color and the default radius", async () => {
    const { BASE_COLORS, RADII, colorTokens } = await import("@tenso-ui/core");
    const css = tokenLayerCss();
    const colors = colorTokens(BASE_COLORS[0]!);
    for (const mode of [colors.light, colors.dark])
      for (const [key, value] of Object.entries(mode)) assert.ok(css.includes(`--${key}: ${value};`), key);
    // Radix: a white page in light mode, gray step 1 in dark mode.
    assert.ok(css.includes("--page: oklch(1 0 0);"));
    assert.ok(css.includes("--page: var(--gray-1);"));
    assert.ok(css.includes(`--radius-factor: ${RADII[0]!.factor};`));
    for (const token of ["--surface-shadow: 0 0 #0000;", "--heading-weight: 600;", "--heading-tracking: normal;"]) {
      assert.ok(css.includes(token), token);
    }
  });

  test("theme ids keep their codes (freeze once 0.1.0 ships)", async () => {
    const { DEFAULT_THEME, encodeThemeId, decodeThemeId, themeFromId } = await import("@tenso-ui/core");
    assert.equal(encodeThemeId(DEFAULT_THEME), "wFftJHnx3L");
    const slateBlue = { base: "slate", color: "blue", radius: "large", body: "figtree", heading: "instrument-serif" };
    assert.equal(encodeThemeId(slateBlue), "artUNyrV63kp");
    assert.equal(
      encodeThemeId({
        base: "sand",
        color: "yellow",
        radius: "large",
        body: "instrument-serif",
        heading: "instrument-serif",
      }),
      "3TWspKej2aTq",
    );
    assert.deepEqual(decodeThemeId("artUNyrV63kp"), slateBlue);
    for (const bad of ["abcdef", "eH6Nla0C", "eH68lA0E3Jwx", ""])
      assert.throws(() => themeFromId(bad), /Invalid theme id/, bad);
    assert.throws(() => encodeThemeId({ base: "nope", radius: "medium", body: "inter" }), /Unknown base color/);
  });

  test("heading, shadow and field options are left out of the id at their defaults", async () => {
    const {
      DEFAULT_THEME,
      encodeThemeId,
      decodeThemeId,
      themeFromId,
      themeFromSelection,
      PRESET_ALPHABET,
      PRESET_MIN_LENGTH,
    } = await import("@tenso-ui/core");
    const Sqids = (await import("sqids")).default;
    const full = {
      base: "sand",
      color: "orange",
      radius: "small",
      body: "manrope",
      heading: "space-grotesk",
      headingWeight: "bold",
      headingTracking: "tight",
    };
    assert.equal(encodeThemeId(full), "IxvXBt6VnKNAjS70V2qY");
    assert.deepEqual(decodeThemeId("IxvXBt6VnKNAjS70V2qY"), full);
    assert.equal(
      encodeThemeId({ ...DEFAULT_THEME, headingWeight: "semibold", headingTracking: "normal", shadow: "none" }),
      "wFftJHnx3L",
    );
    assert.equal(encodeThemeId({ ...DEFAULT_THEME, headingTracking: "tighter" }), "GpUncG9oLYPz3xgHOXV9");

    const defaults = themeFromId("wFftJHnx3L").light;
    assert.ok(!("surface-bg" in defaults) && !("surface-border" in defaults));
    assert.equal(defaults["surface-shadow"], "0 0 #0000");
    assert.equal(defaults["heading-weight"], "600");
    assert.equal(defaults["heading-tracking"], "normal");
    const styled = themeFromId("IxvXBt6VnKNAjS70V2qY").light;
    assert.equal(styled["heading-weight"], "700");
    assert.equal(styled["heading-tracking"], "-0.025em");

    // A single-weight heading font keeps its one weight.
    const serif = themeFromSelection({ ...DEFAULT_THEME, heading: "instrument-serif", headingWeight: "bold" });
    assert.equal(serif.light["heading-weight"], "400");

    // Trailing default fields must be left out, so each theme has one id.
    const sqids = new Sqids({ alphabet: PRESET_ALPHABET, minLength: PRESET_MIN_LENGTH });
    assert.throws(() => themeFromId(sqids.encode([1, 0, 0, 1, 0, 0, 0])), /Invalid theme id/);
    assert.throws(() => themeFromId(sqids.encode([1, 0, 0, 1, 0, 9])), /no radius/);
    // After colors and fonts, options go from the most often changed to the least:
    // radius, fields, heading weight, shadow, letter spacing, heading size.
    assert.deepEqual(decodeThemeId(sqids.encode([1, 0, 0, 1, 0, 4, 2, 0, 1])), {
      ...DEFAULT_THEME,
      radius: "full",
      shadow: "small",
      fields: "soft",
    });
  });

  test("a theme color sets primary from its Radix scale; with none, primary is the gray's darkest step on step 9", async () => {
    const { describeTheme, themeFromSelection, SCALES, COLOR_ROLES } = await import("@tenso-ui/core");
    const colors = (id: string) =>
      describeTheme(id)
        .slice(0, 2)
        .map((row) => row.value);
    const plain = themeFromSelection({ base: "sand", radius: "none", body: "inter" });
    assert.deepEqual(colors(plain.id), ["Sand", "None"]);
    assert.equal(plain.light["primary-9"], "var(--gray-12)");
    assert.equal(plain.light["primary-12"], "var(--gray-12)");
    assert.equal(plain.light["gray-12"], SCALES.sand!.light[11]);
    assert.equal(plain.light["radius-factor"], "0");
    const tinted = themeFromSelection({ base: "sand", color: "ruby", radius: "none", body: "inter" });
    assert.deepEqual(colors(tinted.id), ["Sand", "Ruby"]);
    // Solid backgrounds use step 9 and its hover step 10, in both modes.
    assert.deepEqual(COLOR_ROLES.primary, ["primary", "primary-9"]);
    assert.deepEqual(COLOR_ROLES["primary-hover"], ["primary-hover", "primary-10"]);
    assert.equal(tinted.light["primary-9"], SCALES.ruby!.light[8]);
    assert.equal(tinted.dark!["primary-9"], SCALES.ruby!.dark[8]);
    assert.deepEqual(COLOR_ROLES["primary-foreground"], ["primary-foreground", "primary-contrast"]);
    assert.equal(tinted.light["primary-contrast"], "oklch(1 0 0)");
    assert.equal(tinted.light["gray-1"], plain.light["gray-1"]);
    // Auto takes the gray Radix pairs with the theme color.
    const auto = themeFromSelection({ base: "auto", color: "ruby", radius: "none", body: "inter" });
    assert.deepEqual(colors(auto.id), ["Auto (Mauve)", "Ruby"]);
    assert.equal(auto.light["gray-6"], SCALES.mauve!.light[5]);
    // Bright colors take dark text on step 9, as Radix recommends.
    const amber = themeFromSelection({ base: "auto", color: "amber", radius: "none", body: "inter" });
    assert.equal(amber.light["primary-contrast"], SCALES.sand!.light[11]);
  });

  test("headings use the body font unless they pick their own, and one font installs once", async () => {
    const { themeFromSelection } = await import("@tenso-ui/core");
    const mixed = themeFromSelection({ base: "gray", radius: "medium", body: "inter", heading: "playfair-display" });
    assert.match(mixed.light["font-heading"]!, /^"Playfair Display Variable", ui-serif/);
    assert.match(mixed.light["font-body"]!, /^"Inter Variable", ui-sans-serif/);
    assert.deepEqual(mixed.fonts, ["@fontsource-variable/playfair-display", "@fontsource-variable/inter"]);
    const same = themeFromSelection({ base: "gray", radius: "medium", body: "jetbrains-mono" });
    assert.match(same.light["font-heading"]!, /^"JetBrains Mono Variable", ui-monospace/);
    assert.deepEqual(same.fonts, ["@fontsource-variable/jetbrains-mono"]);
  });
});

describe("command hints", () => {
  test("match how the CLI was run, and never name the unrelated tenso package", async () => {
    const { tensoCommand } = await import("../src/invocation.js");
    assert.equal(tensoCommand("init", ""), "tenso init");
    assert.equal(tensoCommand("init", "npm/10.9.0 node/v22.0.0 darwin arm64 workspaces/false"), "npx tenso-ui init");
    assert.equal(tensoCommand("add hero-1", "pnpm/10.28.0 npm/? node/v22.0.0"), "pnpm dlx tenso-ui add hero-1");
    assert.equal(tensoCommand("list", "yarn/4.5.0 npm/? node/v22.0.0"), "yarn dlx tenso-ui list");
    assert.equal(tensoCommand("list", "yarn/1.22.22 npm/? node/v22.0.0"), "npx tenso-ui list");
    assert.equal(tensoCommand("diff", "bun/1.3.0 npm/? node/v24.3.0"), "bunx tenso-ui diff");
  });

  test("use the project's own copy when the CLI runs from its node_modules", async () => {
    const { tensoCommand } = await import("../src/invocation.js");
    const dir = project();
    try {
      const local = path.join(dir, "node_modules/tenso-ui/dist/index.js");
      mkdirSync(path.dirname(local), { recursive: true });
      writeFileSync(local, "");
      const pnpm = "pnpm/10.28.0 npm/? node/v22.0.0";
      assert.equal(tensoCommand("list", pnpm, local, dir), "pnpm exec tenso list");
      assert.equal(tensoCommand("list", "yarn/4.5.0 npm/? node/v22.0.0", local, dir), "yarn tenso list");
      assert.equal(tensoCommand("list", "bun/1.3.0 npm/? node/v24.3.0", local, dir), "bun run tenso list");
      assert.equal(tensoCommand("list", "npm/10.9.0 node/v22.0.0", local, dir), "npx tenso-ui list");
      // A dlx cache also has a node_modules/tenso-ui, but outside the project.
      const cache = mkdtempSync(path.join(tmpdir(), "tenso-dlx-"));
      const cached = path.join(cache, "node_modules/tenso-ui/dist/index.js");
      mkdirSync(path.dirname(cached), { recursive: true });
      writeFileSync(cached, "");
      assert.equal(tensoCommand("list", pnpm, cached, dir), "pnpm dlx tenso-ui list");
      rmSync(cache, { recursive: true, force: true });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("create", () => {
  test("fails without a terminal when it would have to ask, instead of picking defaults", async () => {
    const { createCommand } = await import("../src/commands/create.js");
    const dir = mkdtempSync(path.join(tmpdir(), "tenso-create-"));
    const isTTY = process.stdin.isTTY;
    process.stdin.isTTY = false;
    try {
      await assert.rejects(createCommand(undefined, dir, {}), /needs a terminal to ask for the project name/);
      await assert.rejects(createCommand("site", dir, {}), /needs a terminal to ask for the framework/);
      assert.equal(existsSync(path.join(dir, "site")), false);
      assert.equal(existsSync(path.join(dir, "my-site")), false);
    } finally {
      process.stdin.isTTY = isTTY;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("detects the package manager that launched the CLI", async () => {
    const { detectInvokingPackageManager } = await import("../src/commands/create.js");
    assert.equal(detectInvokingPackageManager("pnpm/10.28.0 npm/? node/v22"), "pnpm");
    assert.equal(detectInvokingPackageManager("bun/1.3.0"), "bun");
    assert.equal(detectInvokingPackageManager(""), "npm");
  });

  test("drops npm_config_package from the environment of starters and installs", async () => {
    // `npx -p tenso-ui tenso create` exports it, and a nested `npx -y create-astro@latest` then fails.
    const { childEnv } = await import("../src/package-manager.js");
    const env = childEnv({ PATH: "/bin", npm_config_package: "tenso-ui", npm_config_yes: "true" });
    assert.equal("npm_config_package" in env, false);
    assert.equal(env.npm_config_yes, "true");
  });

  test("adds the @/* alias to a tsconfig and keeps its comments", async () => {
    const { addPathAlias } = await import("../src/commands/create.js");
    const dir = mkdtempSync(path.join(tmpdir(), "tenso-create-"));
    const withOptions = path.join(dir, "tsconfig.app.json");
    writeFileSync(withOptions, `{\n  "compilerOptions": {\n    /* Bundler mode */\n    "jsx": "react-jsx"\n  }\n}\n`);
    addPathAlias(withOptions);
    addPathAlias(withOptions);
    const text = readFileSync(withOptions, "utf-8");
    assert.match(text, /\/\* Bundler mode \*\//);
    assert.equal(text.match(/"@\/\*"/g)?.length, 1);
    assert.deepEqual((parseJsonc(text) as { compilerOptions: { paths: unknown } }).compilerOptions.paths, {
      "@/*": ["./src/*"],
    });

    const withoutOptions = path.join(dir, "tsconfig.json");
    writeFileSync(withoutOptions, JSON.stringify({ files: [], references: [{ path: "./tsconfig.app.json" }] }));
    addPathAlias(withoutOptions);
    const parsed = JSON.parse(readFileSync(withoutOptions, "utf-8"));
    assert.deepEqual(parsed.compilerOptions.paths, { "@/*": ["./src/*"] });
    assert.deepEqual(parsed.files, []);
    rmSync(dir, { recursive: true, force: true });
  });

  test("rejects an unknown app, an unknown ui, a pair with no starter, and a folder that isn't empty", async () => {
    const { createCommand } = await import("../src/commands/create.js");
    const dir = mkdtempSync(path.join(tmpdir(), "tenso-create-"));
    await assert.rejects(
      createCommand("site", dir, { app: "gatsby", yes: true }),
      /Unknown app "gatsby"\. Use one of: next, react-router, tanstack, vite, astro\./,
    );
    await assert.rejects(createCommand("site", dir, { app: "next", ui: "angular", yes: true }), /Unknown ui "angular"/);
    await assert.rejects(
      createCommand("site", dir, { app: "next", ui: "astro", yes: true }),
      /--ui astro isn't supported with --app next\. Use: react\./,
    );
    await assert.rejects(createCommand("site", dir, { ui: "vue", yes: true }), /--ui vue isn't supported yet/);
    assert.equal(existsSync(path.join(dir, "site")), false, "nothing runs before the pair is checked");
    mkdirSync(path.join(dir, "site"));
    writeFileSync(path.join(dir, "site", "file.txt"), "x");
    await assert.rejects(createCommand("site", dir, { app: "next", yes: true }), /isn't empty/);
    rmSync(dir, { recursive: true, force: true });
  });

  test("--app takes vite for the single-page app, which wireframe.json stores as spa", async () => {
    const { APP_NAMES, findStarter, parseApp } = await import("../src/commands/create.js");
    assert.equal(parseApp("vite"), "spa");
    assert.equal(parseApp("spa"), "spa", "the wireframe.json name works too");
    assert.equal(parseApp("react-router"), "react-router");
    assert.equal(APP_NAMES.spa, "vite");
    assert.equal(findStarter("spa", "react").title, "Vite + React (single page, no router)");
    assert.equal(parseApp("tanstack"), "tanstack");
    assert.equal(findStarter("tanstack", "react").title, "TanStack Start");
  });

  test("without --ui, Astro gets native components and the rest get React", async () => {
    const { APP_NAMES, findStarter } = await import("../src/commands/create.js");
    for (const app of Object.keys(APP_NAMES) as (keyof typeof APP_NAMES)[]) {
      assert.equal(findStarter(app).ui, app === "astro" ? "astro" : "react", app);
    }
    assert.equal(findStarter("astro", "react").title, "Astro + React");
  });

  test("checks the theme id before running the starter, leaving no folder behind", async () => {
    const { createCommand } = await import("../src/commands/create.js");
    const dir = mkdtempSync(path.join(tmpdir(), "tenso-create-"));
    await assert.rejects(
      createCommand("site", dir, { app: "vite", theme: "NOPE", yes: true }),
      /isn't a valid theme id/,
    );
    assert.equal(existsSync(path.join(dir, "site")), false);
    rmSync(dir, { recursive: true, force: true });
  });

  test("names a package manager that isn't installed instead of failing to spawn it", async () => {
    const { assertPackageManager } = await import("../src/commands/create.js");
    const empty = mkdtempSync(path.join(tmpdir(), "tenso-path-"));
    const original = process.env.PATH;
    process.env.PATH = empty;
    try {
      assert.throws(() => assertPackageManager("bun"), /bun isn't installed, or isn't on your PATH.*--pm/);
    } finally {
      process.env.PATH = original;
      rmSync(empty, { recursive: true, force: true });
    }
    assert.doesNotThrow(() => assertPackageManager("npm"));
  });

  test("checks that the layout code holds only a navbar and a footer before running the starter", async () => {
    const { createCommand } = await import("../src/commands/create.js");
    const dir = mkdtempSync(path.join(tmpdir(), "tenso-create-"));
    const previous = process.env[REGISTRY_ENV];
    process.env[REGISTRY_ENV] = registryTemplate;
    try {
      // hero-1 (3) is a valid code, but not a layout.
      await assert.rejects(
        createCommand("site", dir, { app: "vite", layout: encodePreset([3]), yes: true }),
        /a layout only takes a navbar and a footer/,
      );
      assert.equal(existsSync(path.join(dir, "site")), false);
    } finally {
      if (previous === undefined) delete process.env[REGISTRY_ENV];
      else process.env[REGISTRY_ENV] = previous;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("removes the starter home only when a page replaces it, so --no-example still builds", async () => {
    const { findStarter, parsePageSpecs, removeStarterFiles } = await import("../src/commands/create.js");
    const starter = (files: string[]) => {
      const dir = mkdtempSync(path.join(tmpdir(), "tenso-starter-"));
      for (const file of files) {
        mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
        writeFileSync(path.join(dir, file), "x");
      }
      return dir;
    };
    const has = (dir: string, file: string) => existsSync(path.join(dir, file));

    const vite = starter(["src/App.tsx", "src/App.css"]);
    removeStarterFiles(vite, findStarter("spa", "react"), []);
    assert.ok(has(vite, "src/App.css"), "the starter App.tsx still imports it");
    removeStarterFiles(vite, findStarter("spa", "react"), parsePageSpecs(["/blog=j9wepu"]));
    assert.equal(has(vite, "src/App.css"), false);

    const rr = starter(["app/routes/home.tsx", "app/welcome/welcome.tsx"]);
    const reactRouter = findStarter("react-router", "react");
    removeStarterFiles(rr, reactRouter, []);
    assert.ok(has(rr, "app/welcome/welcome.tsx"), "the starter home.tsx still imports it");
    removeStarterFiles(rr, reactRouter, parsePageSpecs(["/pricing=GpU5c2"]));
    assert.equal(has(rr, "app/routes/home.tsx"), false);
    assert.equal(has(rr, "app/welcome"), false);

    for (const dir of [vite, rr]) rmSync(dir, { recursive: true, force: true });
  });
});

describe("add --overwrite", () => {
  test("replaces only the items named, so a dependency such as utils keeps the user's code", async () => {
    const dir = project();
    await initProject(dir);
    await captureLog(() => addCommand(["button"], dir, { skipInstall: true }));
    const utils = path.join(dir, "lib/utils.ts");
    const button = path.join(dir, "components/ui/button.tsx");
    writeFileSync(utils, `${readFileSync(utils, "utf-8")}\nexport const mine = 1;\n`);
    writeFileSync(button, "// edited\n");

    const dry = await captureLog(() => addCommand(["button"], dir, { dryRun: true, overwrite: true }));
    assert.match(dry, /→ components\/ui\/button\.tsx \(exists, would be replaced\)/);
    assert.match(dry, /→ lib\/utils\.ts \(exists, kept\)/);

    const output = await captureLog(() => addCommand(["button"], dir, { skipInstall: true, overwrite: true }));
    assert.doesNotMatch(readFileSync(button, "utf-8"), /edited/);
    assert.match(readFileSync(utils, "utf-8"), /export const mine = 1;/);
    assert.match(output, /lib\/utils\.ts already exists, kept it \(.*add utils --overwrite.* replaces it\)/);

    await captureLog(() => addCommand(["utils"], dir, { skipInstall: true, overwrite: true }));
    assert.doesNotMatch(readFileSync(utils, "utf-8"), /mine/, "naming utils replaces it");
    rmSync(dir, { recursive: true, force: true });
  });
});

describe("projects without the @/ alias", () => {
  function bare(files: Record<string, string> = {}) {
    const dir = mkdtempSync(path.join(tmpdir(), "tenso-test-"));
    writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "demo", dependencies: { vite: "^8" } }));
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      writeFileSync(path.join(dir, file), content);
    }
    return dir;
  }

  test("add stops before writing, and init and add say what to set up for Vite", async () => {
    const dir = bare({
      "src/index.css": '@import "tailwindcss";\n',
      "tsconfig.json": JSON.stringify({ files: [], references: [{ path: "./tsconfig.app.json" }] }),
      "tsconfig.app.json": JSON.stringify({ compilerOptions: { jsx: "react-jsx" }, include: ["src"] }),
      "vite.config.ts": "export default {};\n",
    });
    const init = await captureLog(() => initProject(dir));
    assert.match(init, /⚠ No tsconfig\.json or jsconfig\.json with a "paths" alias/);
    assert.match(init, /in tsconfig\.app\.json: "paths": \{ "@\/\*": \["\.\/src\/\*"\] \}/);
    assert.match(init, /vite\.config\.ts: resolve: \{ alias/);
    assert.doesNotMatch(init, /^!/m, "warnings use ⚠");

    assert.equal(tryAliasToFsPath("@/components/ui", dir), null);
    await assert.rejects(
      captureLog(() => addCommand(["button"], dir, { skipInstall: true })),
      /"@\/components\/ui" isn't in the "paths".*tsconfig\.app\.json.*Nothing was written/,
    );
    for (const folder of ["components", "lib", "src/components"])
      assert.equal(existsSync(path.join(dir, folder)), false);
    rmSync(dir, { recursive: true, force: true });
  });
});

describe("init and starter CSS", () => {
  test("names the styles outside a layer that would win over the token layer", async () => {
    const { findUnlayeredRules } = await import("../src/commands/init.js");
    // The globals.css of create-next-app.
    const next = `@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@theme inline {
  --color-background: var(--background);
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
  }
}

body {
  font-family: Arial, Helvetica, sans-serif;
}
`;
    assert.deepEqual(findUnlayeredRules(next), [":root", "@media (prefers-color-scheme: dark)", "body"]);
    assert.deepEqual(findUnlayeredRules(`@import "tailwindcss";\n/* body { } */\n${tokenLayerCss()}`), []);
    assert.deepEqual(findUnlayeredRules("@layer base { body { color: red; } }\n@font-face { font-family: X; }"), []);

    const dir = project();
    mkdirSync(path.join(dir, "app"));
    writeFileSync(path.join(dir, "app/globals.css"), next);
    assert.match(
      await captureLog(() => initCommand(dir, { yes: true })),
      /⚠ app\/globals\.css has styles outside a layer \(:root, @media \(prefers-color-scheme: dark\), body\)/,
    );
    const clean = project();
    mkdirSync(path.join(clean, "app"));
    writeFileSync(path.join(clean, "app/globals.css"), '@import "tailwindcss";\n');
    assert.doesNotMatch(await captureLog(() => initCommand(clean, { yes: true })), /outside a layer/);
    for (const folder of [dir, clean]) rmSync(folder, { recursive: true, force: true });
  });

  test("a package.json that isn't valid JSON stops init instead of guessing Next.js", async () => {
    const dir = project();
    writeFileSync(path.join(dir, "package.json"), '{ "dependencies": { "vite": "^8", } ');
    await assert.rejects(initCommand(dir, { yes: true }), /package\.json .* isn't valid JSON/);
    assert.equal(existsSync(path.join(dir, "wireframe.json")), false);
    assert.equal(existsSync(path.join(dir, "app")), false);
    rmSync(dir, { recursive: true, force: true });
  });
});

describe("install commands", () => {
  test("theme use --skip-install and add --skip-install print the command to install what they left out", async () => {
    const dir = project();
    writeFileSync(path.join(dir, "pnpm-lock.yaml"), "");
    await initProject(dir);
    const theme = await captureLog(() =>
      themeUseCommand(encodeThemeId({ base: "gray", radius: "medium", body: "manrope" }), dir, { install: false }),
    );
    assert.match(theme, /Install them: pnpm add @fontsource-variable\/manrope/);
    const add = await captureLog(() => addCommand(["badge"], dir, { skipInstall: true }));
    assert.match(add, /Install them: pnpm add cn/);
    rmSync(dir, { recursive: true, force: true });
  });
});

describe("init and add guard rails", () => {
  test("init stops without package.json instead of guessing the app", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "tenso-test-"));
    try {
      await assert.rejects(initCommand(dir, { yes: true }), /No package\.json in .*Run ".*init" at the root/);
      assert.equal(existsSync(path.join(dir, "wireframe.json")), false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("init says the CSS it creates isn't imported yet", async () => {
    const dir = project();
    try {
      assert.match(await captureLog(() => initCommand(dir, { yes: true })), /Nothing imports it yet/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("add says nothing was written when every item is already in the project", async () => {
    const dir = project();
    try {
      await initProject(dir);
      await captureLog(() => addCommand(["badge"], dir, { skipInstall: true }));
      const again = await captureLog(() => addCommand(["badge"], dir, { skipInstall: true }));
      assert.match(again, /Nothing written: every item is already in the project/);
      assert.doesNotMatch(again, /✓ Done/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("list suggests the namespace of another registry", async () => {
    const dir = project();
    try {
      await initProject(dir);
      saveConfig(dir, { ...loadConfig(dir), registries: { "@tenso-ui": registryTemplate, "@acme": registryTemplate } });
      assert.match(await captureLog(() => listCommand(dir, { registry: "@acme" })), /add @acme\/<name>/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("add takes --json and --no-content only for a page or a layout", () => {
    const result = spawnSync(
      process.execPath,
      [fileURLToPath(new URL("../dist/index.js", import.meta.url)), "add", "badge", "--json"],
      { encoding: "utf-8" },
    );
    assert.equal(result.status, 1);
    assert.match(result.stderr, /--json only works with add page and add layout/);
  });
});

describe("light and dark mode in new projects", () => {
  const starter = async (app: App, files: Record<string, string>) => {
    const dir = project();
    await initProject(dir);
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      writeFileSync(path.join(dir, file), content);
    }
    const { addThemeScript } = await import("../src/operations/theme-script.js");
    const changed = addThemeScript(dir, app);
    const again = addThemeScript(dir, app);
    const read = Object.fromEntries(
      Object.keys(files).map((file) => [file, readFileSync(path.join(dir, file), "utf-8")]),
    );
    rmSync(dir, { recursive: true, force: true });
    return { changed, again, read };
  };
  const importLine = 'import { ThemeScript } from "@/lib/theme-script";';

  test("the script for plain HTML is the one of theme-script", () => {
    const item = JSON.parse(readFileSync(path.join(registryDir, "theme-script.json"), "utf-8"));
    assert.ok(item.files[0].content.includes(THEME_SCRIPT));
  });

  test("theme-toggle brings the script, next to utils wherever that is", async () => {
    const dir = project();
    await initProject(dir);
    const config = loadConfig(dir);
    const toggle = JSON.parse(readFileSync(path.join(registryDir, "theme-toggle.json"), "utf-8"));
    assert.ok(toggle.registryDependencies.includes("theme-script"));
    const { target } = JSON.parse(readFileSync(path.join(registryDir, "theme-script.json"), "utf-8")).files[0];
    const placed = (utils: string) =>
      resolveTargetPath(target, { ...config, aliases: { ...config.aliases, utils } }, dir);
    assert.equal(
      placed("@/lib/utils"),
      path.join(path.dirname(resolveTargetPath("{{utils}}.ts", config, dir)), "theme-script.tsx"),
    );
    assert.ok(placed("@/shared/cn").endsWith(path.join("shared", "theme-script.tsx")));
    rmSync(dir, { recursive: true, force: true });
  });

  test("React root documents get the tag in their head once, and the hydration flag", async () => {
    const roots: [App, string, string][] = [
      [
        "next",
        "src/app/layout.tsx",
        '    <html lang="en" className="antialiased">\n      <body>{children}</body>\n    </html>',
      ],
      [
        "react-router",
        "app/root.tsx",
        '    <html lang="en">\n      <head>\n        <Meta />\n      </head>\n      <body />\n    </html>',
      ],
      [
        "tanstack",
        "src/routes/__root.tsx",
        '    <html lang="en">\n      <head>\n        <HeadContent />\n      </head>\n      <body />\n    </html>',
      ],
    ];
    for (const [app, file, source] of roots) {
      const { changed, again, read } = await starter(app, { [file]: source });
      assert.deepEqual(changed, [file]);
      assert.deepEqual(again, [], "a second run changes nothing");
      assert.ok(read[file]!.startsWith(importLine), app);
      assert.match(read[file]!, /<html suppressHydrationWarning lang="en"/);
      assert.match(read[file]!, /<head>\n {8}<ThemeScript \/>\n/);
      assert.equal(read[file]!.match(/<ThemeScript \/>/g)!.length, 1);
    }
  });

  test("Vite gets the plain script in index.html", async () => {
    const { changed, read } = await starter("spa", {
      "index.html": '<!doctype html>\n<html lang="en">\n  <head>\n    <title>x</title>\n  </head>\n</html>\n',
    });
    assert.deepEqual(changed, ["index.html"]);
    assert.ok(read["index.html"]!.includes(`  <head>\n    <script>${THEME_SCRIPT}</script>\n    <title>`));
  });

  test("Astro gets it in every file with a head, and only there", async () => {
    const { changed, read } = await starter("astro", {
      "src/layouts/SiteLayout.astro":
        '---\nimport "../x.css";\n---\n\n<html lang="en">\n  <head>\n  </head>\n</html>\n',
      "src/pages/index.astro": "---\n---\n\n<SiteLayout />\n",
    });
    assert.deepEqual(changed, ["src/layouts/SiteLayout.astro"]);
    assert.ok(read["src/layouts/SiteLayout.astro"]!.startsWith(`---\n${importLine}\n`));
  });

  test("a root document it doesn't recognize is left alone", async () => {
    const { changed, read } = await starter("next", { "src/app/layout.tsx": "export default () => null;\n" });
    assert.deepEqual(changed, []);
    assert.equal(read["src/app/layout.tsx"], "export default () => null;\n");
  });
});
