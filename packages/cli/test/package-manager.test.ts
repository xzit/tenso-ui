import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { install } from "../src/commands/create.js";
import { installDependencies } from "../src/package-manager.js";

const originalPath = process.env.PATH;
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
  rmSync(root, { recursive: true, force: true });
});

/** Puts a pnpm first on the PATH that runs `script` in the project and exits with code 1. */
function failingPnpm(script: string) {
  const bin = path.join(root, "bin");
  mkdirSync(bin);
  const file = path.join(bin, "pnpm");
  writeFileSync(file, `#!/bin/sh\n${script}\nexit 1\n`);
  chmodSync(file, 0o755);
  process.env.PATH = `${bin}${path.delimiter}${originalPath}`;
}

const LIST_CN = `echo '{"dependencies":{"cn":"^0.5.2"}}' > package.json`;

describe("installDependencies", { skip: process.platform === "win32" }, () => {
  test("a failed exit with every package in place is a success, as with pnpm's ignored build scripts", () => {
    failingPnpm(`${LIST_CN}\nmkdir -p node_modules/cn`);
    assert.deepEqual(installDependencies(project, ["cn"], { quiet: true }), {
      installed: ["cn"],
      skipped: [],
      ok: true,
    });
  });

  test("a failed exit that installed nothing is a failure", () => {
    failingPnpm("");
    const result = installDependencies(project, ["cn"], { quiet: true });
    assert.equal(result.ok, false);
    assert.match(result.error ?? "", /pnpm add cn" exited with code 1/);
  });

  test("a failed exit with a package listed but missing from node_modules is a failure", () => {
    failingPnpm(LIST_CN);
    assert.equal(installDependencies(project, ["cn"], { quiet: true }).ok, false);
  });
});

describe("install in create", { skip: process.platform === "win32" }, () => {
  test("goes on after a failed exit with every package in place", () => {
    failingPnpm(`${LIST_CN}\nmkdir -p node_modules/cn`);
    install("pnpm", project);
    install("pnpm", project, ["cn"]);
  });

  test("stops when a package is missing", () => {
    failingPnpm(LIST_CN);
    assert.throws(() => install("pnpm", project), /pnpm install" exited with code 1/);
    assert.throws(() => install("pnpm", project, ["cn"], true), /pnpm add -D cn" exited with code 1/);
  });
});
