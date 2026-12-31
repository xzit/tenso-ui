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

  // Yarn 1 refuses to install a package when a dependency needs a newer Node.js, even if the CLI runs on it.
  test("every dependency supports the oldest Node.js the CLI does", () => {
    const minimum = (range = ">=0") => {
      const [major = 0, minor = 0] = (/\d+(\.\d+)?/.exec(range)?.[0] ?? "0").split(".").map(Number);
      return major * 1000 + minor;
    };
    const cli = JSON.parse(read("../package.json"));
    for (const name of Object.keys(cli.dependencies)) {
      const { version, engines } = JSON.parse(read(`../node_modules/${name}/package.json`));
      assert.ok(
        minimum(engines?.node) <= minimum(cli.engines.node),
        `${name}@${version} needs Node.js ${engines?.node}, but tenso-ui supports ${cli.engines.node}`,
      );
    }
  });
});
