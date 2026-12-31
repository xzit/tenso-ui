import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createCommand } from "../src/commands/create.js";
import { installDependencies } from "../src/package-manager.js";
import { REGISTRY_ENV } from "../src/registry-client.js";

const registryDir = fileURLToPath(new URL("../../registry/dist/r/", import.meta.url));
const originalPath = process.env.PATH;
const originalRegistry = process.env[REGISTRY_ENV];
let root: string;
let project: string;

beforeEach(() => {
  root = mkdtempSync(path.join(os.tmpdir(), "tenso-pm-"));
  project = path.join(root, "project");
  mkdirSync(project);
  writeFileSync(path.join(project, "package.json"), "{}");
  writeFileSync(path.join(project, "pnpm-lock.yaml"), "");
});

afterEach(() => {
  process.env.PATH = originalPath;
  if (originalRegistry === undefined) delete process.env[REGISTRY_ENV];
  else process.env[REGISTRY_ENV] = originalRegistry;
  rmSync(root, { recursive: true, force: true });
});

/** Puts a `name` command that runs `script` first on the PATH. */
function fakeBin(name: string, script: string) {
  const bin = path.join(root, "bin");
  mkdirSync(bin, { recursive: true });
  const file = path.join(bin, name);
  writeFileSync(file, `#!/bin/sh\n${script}\n`);
  chmodSync(file, 0o755);
  process.env.PATH = `${bin}${path.delimiter}${originalPath}`;
}

const fakePnpm = (script: string) => fakeBin("pnpm", script);

/** How pnpm 11 ends an install that left build scripts out. */
const IGNORED_BUILDS = `[ "$pnpm_config_strict_dep_builds" = false ]`;

describe("installDependencies", { skip: process.platform === "win32" }, () => {
  test("build scripts that pnpm left out aren't a failure", () => {
    fakePnpm(IGNORED_BUILDS);
    assert.deepEqual(installDependencies(project, ["cn"], { quiet: true }), {
      installed: ["cn"],
      skipped: [],
      ok: true,
    });
  });

  test("a failed exit is a failure", () => {
    fakePnpm("exit 1");
    const result = installDependencies(project, ["cn"], { quiet: true });
    assert.equal(result.ok, false);
    assert.match(result.error ?? "", /pnpm add cn" exited with code 1/);
  });
});

test("installDependencies on Windows, where it needs a shell, refuses names the shell would run", () => {
  const platform = Object.getOwnPropertyDescriptor(process, "platform")!;
  Object.defineProperty(process, "platform", { ...platform, value: "win32" });
  try {
    const result = installDependencies(project, ["cn & echo hi"], { quiet: true });
    assert.equal(result.ok, false);
    assert.match(result.error ?? "", /isn't a package name/);
  } finally {
    Object.defineProperty(process, "platform", platform);
  }
});

describe("create with pnpm", { skip: process.platform === "win32" }, () => {
  /** An Astro starter whose `astro add` starts its own pnpm, as the real one does. */
  const astroPnpm = (install: string) => `
case "$1" in
  --version) ;;
  dlx)
    mkdir "$3" && cd "$3"
    echo '{"dependencies":{"astro":"^7.0.0"}}' > package.json
    echo '{}' > tsconfig.json
    touch pnpm-lock.yaml ;;
  exec)
    pnpm add react || exit 1
    mkdir -p src/styles
    echo '@import "tailwindcss";' > src/styles/global.css ;;
  *) ${install} ;;
esac`;
  const create = () => createCommand("site", root, { app: "astro", packageManager: "pnpm", example: false, yes: true });

  beforeEach(() => {
    process.env[REGISTRY_ENV] = `${pathToFileURL(registryDir).href}{name}.json`;
    // create asks npm which Node.js Astro needs; answering here keeps the tests offline.
    fakeBin("npm", "echo '>=20'");
  });

  test("build scripts that pnpm left out don't stop it, not even inside astro add", async () => {
    fakePnpm(astroPnpm(IGNORED_BUILDS));
    await create();
    assert.ok(existsSync(path.join(root, "site/wireframe.json")));
  });

  test("an install that fails stops it", async () => {
    fakePnpm(astroPnpm("exit 1"));
    await assert.rejects(create(), /pnpm install" exited with code 1/);
  });

  test("a Node.js that Astro refuses stops it before the starter runs", async () => {
    fakePnpm(astroPnpm(IGNORED_BUILDS));
    fakeBin("npm", "echo '>=999.1.0'");
    await assert.rejects(create(), /astro needs Node\.js >=999\.1\.0, and this is .*--app/);
    assert.equal(existsSync(path.join(root, "site")), false);
  });

  test("a Node.js requirement that npm can't tell doesn't stop it", async () => {
    fakePnpm(astroPnpm(IGNORED_BUILDS));
    fakeBin("npm", "exit 1");
    await create();
    assert.ok(existsSync(path.join(root, "site/wireframe.json")));
  });
});
