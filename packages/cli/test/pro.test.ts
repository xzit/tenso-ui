import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { authHeaders, authOrigin, hasProAccess } from "../src/auth.js";
import { initCommand } from "../src/commands/init.js";
import { loadConfig, saveConfig } from "../src/config.js";
import { planAdd, runAdd } from "../src/operations/add.js";
import { computeDiff } from "../src/commands/diff.js";

const builtRegistry = fileURLToPath(new URL("../../registry/dist/r/", import.meta.url));
const dirs: string[] = [];
const saved = { ...process.env };

function temp(prefix: string) {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}

/** A copy of the built registry with a Pro block in its index and its item under pro/. */
function registryWithPro() {
  const dir = temp("tenso-pro-registry-");
  cpSync(builtRegistry, dir, { recursive: true });
  const index = JSON.parse(readFileSync(path.join(dir, "index.json"), "utf-8"));
  index.push({
    name: "hero-pro",
    type: "registry:block",
    title: "Hero Pro",
    description: "A Pro hero.",
    category: "hero",
    pro: true,
    registryDependencies: ["button"],
  });
  writeFileSync(path.join(dir, "index.json"), JSON.stringify(index));
  mkdirSync(path.join(dir, "pro"));
  writeFileSync(
    path.join(dir, "pro", "hero-pro.json"),
    JSON.stringify({
      name: "hero-pro",
      type: "registry:block",
      pro: true,
      registryDependencies: ["button"],
      files: [
        {
          path: "src/components/blocks/hero-pro.tsx",
          target: "{{blocks}}/hero-pro.tsx",
          content:
            'import { Button } from "{{ui}}/button";\nexport function HeroPro() {\n  return <Button>Pro</Button>;\n}\n',
        },
      ],
    }),
  );
  return pathToFileURL(dir).href + "/{name}.json";
}

async function project(registry: string) {
  const dir = temp("tenso-pro-");
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "demo" }));
  // "@/" at the project root, as a project with no src/ folder sets it.
  writeFileSync(path.join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths: { "@/*": ["./*"] } } }));
  await initCommand(dir, { yes: true });
  saveConfig(dir, { ...loadConfig(dir), registries: { "@tenso-ui": registry } });
  return dir;
}

before(() => {
  assert.ok(existsSync(builtRegistry), "build the registry first: pnpm build");
});

beforeEach(() => {
  process.env = { ...saved, TENSO_HOME: temp("tenso-home-") };
  delete process.env.TENSO_API_KEY;
  delete process.env.TENSO_REGISTRY_URL;
});

after(() => {
  process.env = saved;
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

describe("Pro blocks in tenso add", () => {
  test("without an API key, a Pro block is locked and the rest is installed", async () => {
    const dir = await project(registryWithPro());
    const plan = await planAdd(["hero-pro", "badge"], dir);
    assert.deepEqual(
      plan.locked.map((entry) => entry.name),
      ["hero-pro"],
    );
    assert.match(plan.locked[0]!.message, /TENSO_API_KEY/);
    assert.ok(plan.items.some((item) => item.name === "badge"));
  });

  test("with TENSO_API_KEY, a Pro block comes from the Pro route with its dependencies", async () => {
    process.env.TENSO_API_KEY = "tenso_test";
    const dir = await project(registryWithPro());
    const result = await runAdd(["hero-pro"], dir, { skipInstall: true, quiet: true });
    assert.deepEqual(result.plan.locked, []);
    assert.ok(existsSync(path.join(dir, "components/blocks/hero-pro.tsx")));
    assert.ok(existsSync(path.join(dir, "components/ui/button.tsx")));
  });
});

describe("Pro blocks in tenso diff", () => {
  test("leaves Pro blocks out without access, and checks them from the Pro route with it", async () => {
    const dir = await project(registryWithPro());
    const locked = await computeDiff([], dir);
    assert.deepEqual(locked.skipped, []);
    assert.deepEqual(
      (await computeDiff(["hero-pro"], dir)).skipped.map((skip) => skip.item),
      ["hero-pro"],
    );

    process.env.TENSO_API_KEY = "tenso_test";
    await runAdd(["hero-pro"], dir, { skipInstall: true, quiet: true });
    const result = await computeDiff([], dir);
    assert.ok(result.files.some((file) => file.item === "hero-pro" && file.status === "unchanged"));
  });
});

describe("account headers", () => {
  test("go only to the tenso/ui site, and TENSO_API_KEY wins over the session", () => {
    assert.equal(hasProAccess(), false);
    assert.deepEqual(authHeaders("https://ui.tenso.co/r/pro/hero-pro.json"), {});
    process.env.TENSO_API_KEY = "tenso_key";
    assert.equal(hasProAccess(), true);
    assert.deepEqual(authHeaders("https://ui.tenso.co/r/pro/hero-pro.json"), { "x-api-key": "tenso_key" });
    assert.deepEqual(authHeaders("https://registry.example.com/r/hero.json"), {});
  });

  test("follow TENSO_REGISTRY_URL to a local server, never a registry from wireframe.json", () => {
    assert.equal(authOrigin(), "https://ui.tenso.co");
    process.env.TENSO_REGISTRY_URL = "http://localhost:3000/r/{name}.json";
    assert.equal(authOrigin(), "http://localhost:3000");
  });
});
