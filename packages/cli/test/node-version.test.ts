import assert from "node:assert/strict";
import { test } from "node:test";
import { nodeSatisfies } from "../src/node-version.js";

test("nodeSatisfies reads the ranges packages use in engines.node", () => {
  const cases: [version: string, range: string, expected: boolean][] = [
    ["22.12.0", ">=22.23.4", false],
    ["22.23.4", ">=22.23.4", true],
    ["24.0.0", ">=22.23.4", true],
    ["v22.9.0", ">=22.12", false],
    ["21.7.0", "^20.19.0 || >=22.12.0", false],
    ["20.19.1", "^20.19.0||>=22.12.0", true],
    ["23.1.0", "^20.19.0 || ^22.13.0 || >=24", false],
    ["22.1.0", "22", true],
    ["20.1.0", "22", false],
    // A range it can't read never stops anyone.
    ["22.12.0", ">=18 <20", true],
    ["22.12.0", "*", true],
  ];
  for (const [version, range, expected] of cases) {
    assert.equal(nodeSatisfies(version, range), expected, `${version} in ${range}`);
  }
});
