import { spawnSync } from "node:child_process";
import { childEnv } from "./package-manager.js";

type Version = [major: number, minor: number, patch: number];

function compare(a: Version, b: Version): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/**
 * Whether a Node.js version is in an `engines.node` range, for the forms packages use there: ">=22.12.0",
 * "^20.19.0 || >=22.12.0" or "22". Anything else counts as supported, so a range this can't read never stops anyone.
 */
export function nodeSatisfies(version: string, range: string): boolean {
  const [major = 0, minor = 0, patch = 0] = version.replace(/^v/, "").split(".").map(Number.parseFloat);
  const current: Version = [major, minor, patch];
  return range.split("||").some((part) => {
    const match = /^(>=|\^)?\s*v?(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(part.trim());
    if (!match) return true;
    const minimum: Version = [Number(match[2]), Number(match[3] ?? 0), Number(match[4] ?? 0)];
    if (match[1] === ">=") return compare(current, minimum) >= 0;
    // Without an operator only a bare major ("22") is a range; an exact version isn't worth telling apart.
    if (!match[1] && match[3] !== undefined) return true;
    return current[0] === minimum[0] && compare(current, minimum) >= 0;
  });
}

/**
 * The `engines.node` of the latest version of a package, or null when it can't be read. Asks npm, which comes with
 * Node.js, so a private registry or a proxy set up in .npmrc works.
 */
function latestNodeRange(pkg: string): string | null {
  const result = spawnSync("npm", ["view", `${pkg}@latest`, "engines.node"], {
    encoding: "utf-8",
    env: childEnv(),
    timeout: 15_000,
    shell: process.platform === "win32",
  });
  return (result.status === 0 && result.stdout.trim()) || null;
}

/**
 * Fails when a framework refuses to run on this Node.js, before its starter leaves a half-made project behind. The
 * range comes from npm because the starter installs the latest version, which can ask for more than this CLI does.
 */
export function assertNodeVersion(pkg: string, version = process.versions.node) {
  const range = latestNodeRange(pkg);
  if (range && !nodeSatisfies(version, range)) {
    throw new Error(
      `The latest ${pkg} needs Node.js ${range}, and this is ${version}. Update Node.js, or pick another framework with --app.`,
    );
  }
}
