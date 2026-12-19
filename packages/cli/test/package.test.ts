import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf-8");

// npm only packs files inside packages/cli, so these are copies of the repo's own.
describe("published files", () => {
  test("THIRD_PARTY_NOTICES.md is the same as the repo's (copy it after editing the root one)", () => {
    assert.equal(read("../THIRD_PARTY_NOTICES.md"), read("../../../THIRD_PARTY_NOTICES.md"));
  });

  test("LICENSE is the same as the repo's", () => {
    assert.equal(read("../LICENSE"), read("../../../LICENSE"));
  });
});
