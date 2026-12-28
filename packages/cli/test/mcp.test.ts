import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { createMcpServer, searchIndex, toolError } from "../src/commands/mcp.js";
import { initCommand } from "../src/commands/init.js";
import { loadConfig, saveConfig } from "../src/config.js";
import { runAdd } from "../src/operations/add.js";
import { fetchRegistryIndex } from "../src/registry-client.js";

const registryDir = fileURLToPath(new URL("../../registry/dist/r/", import.meta.url));
const registryTemplate = pathToFileURL(registryDir).href + "{name}.json";
const cliEntry = fileURLToPath(new URL("../dist/index.js", import.meta.url));

const dirs: string[] = [];

async function project() {
  const dir = mkdtempSync(path.join(tmpdir(), "tenso-mcp-"));
  dirs.push(dir);
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "demo" }));
  // "@/" at the project root, as a project with no src/ folder sets it.
  writeFileSync(path.join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths: { "@/*": ["./*"] } } }));
  await initCommand(dir, { yes: true });
  saveConfig(dir, { ...loadConfig(dir), registries: { "@tenso-ui": registryTemplate } });
  return dir;
}

async function connect(cwd: string) {
  const server = createMcpServer({ cwd, version: "0.0.0-test" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(clientTransport);
  return client;
}

async function call(client: Client, name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  const text = (result.content as { type: string; text: string }[])[0].text;
  return { isError: Boolean(result.isError), text, data: result.isError ? undefined : JSON.parse(text) };
}

before(() => {
  assert.ok(existsSync(registryDir), "build the registry first: pnpm build");
});

after(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

describe("runAdd", () => {
  test("writes items and reports them without printing anything", async () => {
    const dir = await project();
    const original = console.log;
    let printed = 0;
    console.log = () => void printed++;
    try {
      const result = await runAdd(["hero-1"], dir, { skipInstall: true });
      assert.deepEqual(result.plan.requested, ["hero-1"]);
      assert.ok(result.plan.addedDependencies.includes("button"));
      const hero = result.items.find((item) => item.name === "hero-1")!;
      assert.equal(hero.writtenFiles.length, 1);
      assert.ok(existsSync(hero.writtenFiles[0]));
    } finally {
      console.log = original;
    }
    assert.equal(printed, 0);
  });
});

describe("searchIndex", () => {
  test("ranks name and category matches first", async () => {
    const dir = await project();
    const index = await fetchRegistryIndex(loadConfig(dir));
    const results = searchIndex(index, "pricing");
    assert.equal(results[0].category, "pricing");
    assert.equal(searchIndex(index, "zzz-nothing").length, 0);
  });
});

describe("mcp tools", () => {
  test("lists the eleven tools", async () => {
    const client = await connect(await project());
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((tool) => tool.name).sort(), [
      "add_items",
      "add_layout",
      "add_page",
      "apply_theme",
      "get_project_config",
      "get_theme_css",
      "list_items",
      "list_theme_options",
      "search_items",
      "view_item",
      "view_preset",
    ]);
    await client.close();
  });

  test("get_project_config reports aliases and an unconfigured folder", async () => {
    const dir = await project();
    const client = await connect(dir);
    const { data } = await call(client, "get_project_config");
    assert.equal(data.configured, true);
    assert.equal(data.aliases.blocks.path, "components/blocks");

    const empty = mkdtempSync(path.join(tmpdir(), "tenso-mcp-empty-"));
    dirs.push(empty);
    const missing = await call(client, "get_project_config", { cwd: empty });
    assert.equal(missing.data.configured, false);
    await client.close();
  });

  test("list_items, search_items and view_item read the registry", async () => {
    const client = await connect(await project());
    const blocks = await call(client, "list_items", { type: "block" });
    assert.ok(blocks.data.count > 0);
    assert.ok(blocks.data.items.every((item: { type: string }) => item.type === "block"));

    const heroes = await call(client, "list_items", { category: "hero" });
    assert.ok(heroes.data.items.some((item: { name: string }) => item.name === "hero-1"));

    const found = await call(client, "search_items", { query: "footer" });
    assert.equal(found.data.items[0].category, "footer");

    const viewed = await call(client, "view_item", { names: ["hero-1"] });
    assert.match(viewed.data.items[0].files[0].content, /from "@\/components\/ui\/badge"/);
    await client.close();
  });

  test("view_item leaves out files for other component languages", async () => {
    const dir = await project();
    writeFileSync(
      path.join(dir, "box.json"),
      JSON.stringify({
        name: "box",
        type: "registry:ui",
        ui: ["react", "astro"],
        files: [
          { path: "box.tsx", content: "react", target: "{{ui}}/box.tsx", ui: "react" },
          { path: "box.astro", content: "astro", target: "{{ui}}/box.astro", ui: "astro" },
        ],
      }),
    );
    writeFileSync(path.join(dir, "index.json"), "[]");
    saveConfig(dir, { ...loadConfig(dir), registries: { "@tenso-ui": pathToFileURL(dir).href + "/{name}.json" } });
    const client = await connect(dir);
    const viewed = await call(client, "view_item", { names: ["box"] });
    assert.deepEqual(
      viewed.data.items[0].files.map((file: { content: string }) => file.content),
      ["react"],
    );
    await client.close();
  });

  test("add_items writes files, reports dependencies and keeps existing files", async () => {
    const dir = await project();
    const client = await connect(dir);

    const dry = await call(client, "add_items", { names: ["hero-1"], dryRun: true });
    assert.deepEqual(dry.data.items.find((item: { name: string }) => item.name === "hero-1").files, [
      "components/blocks/hero-1.tsx",
    ]);
    assert.ok(!existsSync(path.join(dir, "components/blocks/hero-1.tsx")));

    const added = await call(client, "add_items", { names: ["hero-1"], skipInstall: true });
    const hero = added.data.items.find((item: { name: string }) => item.name === "hero-1");
    assert.deepEqual(hero.written, ["components/blocks/hero-1.tsx"]);
    assert.ok(added.data.addedDependencies.includes("button"));
    assert.doesNotMatch(readFileSync(path.join(dir, "components/blocks/hero-1.tsx"), "utf-8"), /\{\{/);

    const again = await call(client, "add_items", { names: ["hero-1"], skipInstall: true });
    assert.deepEqual(again.data.items.find((item: { name: string }) => item.name === "hero-1").skipped, [
      "components/blocks/hero-1.tsx",
    ]);
    await client.close();
  });

  test("view_preset and add_page read and apply a preset code", async () => {
    const dir = await project();
    const client = await connect(dir);
    const preset = await call(client, "view_preset", { code: "fG9iWndS" });
    assert.deepEqual(
      preset.data.blocks.map((block: { name: string }) => block.name),
      ["navbar-1", "hero-1", "footer-1"],
    );

    const dry = await call(client, "add_page", { route: "/", code: "fG9iWndS", dryRun: true });
    assert.equal(dry.isError, false, dry.text);
    assert.ok(!existsSync(path.join(dir, "app/page.tsx")));

    const added = await call(client, "add_page", { route: "/", code: "fG9iWndS", skipInstall: true });
    assert.equal(added.isError, false, added.text);
    assert.match(readFileSync(path.join(dir, "app/page.tsx"), "utf-8"), /<Hero1\n {10}eyebrow="Tagline"/);

    const again = await call(client, "add_page", { route: "/", code: "fG9iWndS", skipInstall: true });
    assert.equal(again.isError, true, "an existing page stops the call");
    assert.match(again.text, /app\/page\.tsx already exists\. Replace it with overwrite: true/);

    const bare = await call(client, "add_page", {
      route: "/",
      code: "fG9iWndS",
      content: false,
      overwrite: true,
      skipInstall: true,
    });
    assert.equal(bare.isError, false, bare.text);
    assert.match(readFileSync(path.join(dir, "app/page.tsx"), "utf-8"), /<Hero1 \/>/);

    const layoutDry = await call(client, "add_layout", { code: "KA5YQe", dryRun: true });
    assert.equal(layoutDry.isError, false, layoutDry.text);
    assert.equal(layoutDry.data.file.action, "create");
    assert.ok(!existsSync(path.join(dir, "app/(site)/layout.tsx")));

    const layout = await call(client, "add_layout", { code: "KA5YQe", skipInstall: true });
    assert.equal(layout.isError, false, layout.text);
    assert.deepEqual(layout.data.outside, ["app/page.tsx"], "the page added before the layout is named");
    assert.match(readFileSync(path.join(dir, "app/(site)/layout.tsx"), "utf-8"), /<Navbar1\n[\s\S]*<Footer1\n/);

    const inside = await call(client, "add_page", { route: "/about", code: "j9wepu", skipInstall: true });
    assert.equal(inside.isError, false, inside.text);
    assert.equal(inside.data.layout, true);
    assert.ok(existsSync(path.join(dir, "app/(site)/about/page.tsx")));

    const notLayout = await call(client, "add_layout", { code: "fG9iWndS" });
    assert.equal(notLayout.isError, true, "a page code isn't a layout");

    const bad = await call(client, "add_page", { route: "/", code: "nope" });
    assert.equal(bad.isError, true);
    await client.close();
  });

  test("add_items and view_item return errors as tool errors", async () => {
    const client = await connect(await project());
    const unknown = await call(client, "view_item", { names: ["does-not-exist"] });
    assert.equal(unknown.isError, true);

    const empty = mkdtempSync(path.join(tmpdir(), "tenso-mcp-empty-"));
    dirs.push(empty);
    const notSetUp = await call(client, "add_items", { names: ["hero-1"], cwd: empty });
    assert.equal(notSetUp.isError, true);
    assert.match(notSetUp.text, /tenso-ui init/);
    await client.close();
  });
});

describe("theme tools", () => {
  test("list_theme_options returns styles with ids and every option", async () => {
    const client = await connect(await project());
    const { data } = await call(client, "list_theme_options");
    assert.ok(data.styles.length > 1);
    for (const style of data.styles) {
      assert.ok(style.description, `${style.name} has a description`);
      assert.match(style.id, /^[a-zA-Z0-9]{6,}$/);
    }
    assert.equal(data.bases[0].id, "auto");
    assert.ok(data.colors.every((color: { autoBase: string }) => color.autoBase));
    assert.ok(data.fonts.some((font: { category: string }) => font.category === "display"));
    await client.close();
  });

  test("apply_theme builds a theme from a style and overrides, with a dry run first", async () => {
    const { buildTheme, LIGHT_SELECTOR } = await import("@tenso-ui/core");
    const dir = await project();
    const client = await connect(dir);
    const css = path.join(dir, loadConfig(dir).tailwind.css);
    const before = readFileSync(css, "utf-8");

    const dry = await call(client, "apply_theme", { style: "Care", color: "blue", dryRun: true });
    assert.equal(dry.data.dryRun, true);
    assert.equal(dry.data.id, buildTheme({ style: "Care", color: "blue" }).id);
    assert.match(dry.data.url, /\/themes\?theme=/);
    assert.ok(dry.data.light.length > 0);
    assert.equal(readFileSync(css, "utf-8"), before);

    const applied = await call(client, "apply_theme", { style: "Care", color: "blue", skipInstall: true });
    assert.equal(applied.isError, false);
    const after = readFileSync(css, "utf-8");
    assert.ok(after.includes(LIGHT_SELECTOR));
    assert.ok(after.includes("@fontsource-variable/lora"));
    await client.close();
  });

  test("apply_theme takes an id, and explains unknown values", async () => {
    const { DEFAULT_THEME, encodeThemeId } = await import("@tenso-ui/core");
    const client = await connect(await project());
    const id = encodeThemeId({ ...DEFAULT_THEME, color: "teal" });
    const byId = await call(client, "apply_theme", { id, dryRun: true });
    assert.equal(byId.data.id, id);

    const both = await call(client, "apply_theme", { id, color: "blue", dryRun: true });
    assert.equal(both.isError, true);
    const unknown = await call(client, "apply_theme", { color: "chartreuse", dryRun: true });
    assert.equal(unknown.isError, true);
    assert.match(unknown.text, /Unknown theme color "chartreuse"\. Use a hex color or one of:/);
    const style = await call(client, "apply_theme", { style: "Nope", dryRun: true });
    assert.match(style.text, /Unknown style "Nope"/);
    await client.close();
  });
});

describe("custom colors over MCP", () => {
  test("apply_theme and get_theme_css take a hex theme color", async () => {
    const client = await connect(await project());
    const dry = await call(client, "apply_theme", { color: "#6e56cf", dryRun: true });
    assert.equal(dry.isError, false);
    const { decodeThemeId } = await import("@tenso-ui/core");
    assert.deepEqual(decodeThemeId(dry.data.id), { base: "auto", color: "#6e56cf", body: "inter", radius: "medium" });
    assert.ok(
      dry.data.light.some(
        (change: { key: string; to: string }) => change.key === "primary-9" && change.to === "#6e56cf",
      ),
    );

    const css = await call(client, "get_theme_css", { id: dry.data.id });
    assert.match(css.data.css, /@layer base \{/);
    assert.match(css.data.css, /--primary-9: #6e56cf;/);
    const bad = await call(client, "get_theme_css", { base: "#8b8d98" });
    assert.equal(bad.isError, true);
    await client.close();
  });
});

describe("tenso mcp over stdio", () => {
  test(
    "the built CLI answers on stdout with JSON-RPC only",
    { skip: !existsSync(cliEntry) && "build the CLI first" },
    async () => {
      const dir = await project();
      const transport = new StdioClientTransport({
        command: process.execPath,
        args: [cliEntry, "mcp", "--cwd", dir],
        stderr: "pipe",
      });
      const client = new Client({ name: "test", version: "0.0.0" });
      await client.connect(transport);
      try {
        const { tools } = await client.listTools();
        assert.equal(tools.length, 11);
        const result = await call(client, "add_items", { names: ["button"], skipInstall: true });
        assert.deepEqual(result.data.items.find((item: { name: string }) => item.name === "button").written, [
          "components/ui/button.tsx",
        ]);
      } finally {
        // A failed assertion must not leave the server running, or the test run never ends.
        await client.close();
      }
    },
  );
});

describe("tool errors", () => {
  test("name the tool's parameters instead of CLI flags, but keep the commands meant for the user", async () => {
    const dir = await project();
    const client = await connect(dir);
    await call(client, "add_page", { route: "/pricing", code: "GpU5c2", skipInstall: true });
    const again = await call(client, "add_page", { route: "/pricing", code: "GpU5c2", skipInstall: true });
    assert.equal(again.isError, true);
    assert.match(again.text, /Replace it with overwrite: true/);
    assert.doesNotMatch(again.text, /--overwrite/);

    const dry = await call(client, "add_page", { route: "/pricing", code: "GpU5c2", dryRun: true });
    assert.match(dry.data.blocked, /already exists/);

    assert.match(
      toolError(new Error('Run "tenso add layout KA5YQe --overwrite" or pass --dry-run.')).content[0].text,
      /"tenso add layout KA5YQe --overwrite" or pass dryRun: true\./,
    );
  });
});
