import { realpathSync } from "node:fs";
import path from "node:path";

/**
 * How to type a tenso command so it works the way this run was started, for the hints the CLI
 * prints ("Run … first", "Next: …").
 *
 * The bare `tenso` bin is only on the PATH after a global install. A run through npx, pnpm dlx,
 * yarn dlx, bunx or a package.json script has `npm_config_user_agent`. When the CLI runs from the
 * project's own node_modules (a pinned dev dependency), the hint uses the runner that runs that
 * copy (`pnpm exec tenso`…), since `pnpm dlx` and `yarn dlx` always download the latest version.
 * Otherwise it uses that runner with the `tenso-ui` package, which has a `tenso-ui` bin too.
 * Never suggest `npx tenso`: `tenso` on npm is another package.
 *
 * @param args the command's arguments, e.g. `add hero-1`
 * @param userAgent `npm_config_user_agent`, e.g. `pnpm/10.28.0 npm/? node/v22.0.0 darwin arm64`
 * @param scriptPath the running CLI file, `process.argv[1]`
 * @param cwd the folder the command runs in
 */
export function tensoCommand(
  args: string,
  userAgent = process.env.npm_config_user_agent ?? "",
  scriptPath = process.argv[1] ?? "",
  cwd = process.cwd(),
): string {
  return `${tensoRunner(userAgent, installedInProject(scriptPath, cwd))} ${args}`;
}

function tensoRunner(userAgent: string, local: boolean): string {
  if (!userAgent) return "tenso";
  const [name, version = ""] = (userAgent.split(" ")[0] ?? "").split("/");
  if (name === "pnpm") return local ? "pnpm exec tenso" : "pnpm dlx tenso-ui";
  if (name === "bun") return local ? "bun run tenso" : "bunx tenso-ui";
  if (name === "yarn" && local) return "yarn tenso";
  // Yarn 1 has no dlx.
  if (name === "yarn" && !version.startsWith("1.")) return "yarn dlx tenso-ui";
  return "npx tenso-ui";
}

function realpath(file: string) {
  try {
    return realpathSync(file);
  } catch {
    return file;
  }
}

/**
 * True when the CLI file sits in a node_modules/tenso-ui of the project (or a parent folder, in a
 * monorepo). The npx and pnpm dlx caches also hold a node_modules/tenso-ui, but outside the project.
 */
function installedInProject(scriptPath: string, cwd: string): boolean {
  const marker = `${path.sep}node_modules${path.sep}`;
  const file = realpath(scriptPath);
  if (!file.includes(`${marker}tenso-ui${path.sep}`)) return false;
  const root = file.slice(0, file.indexOf(marker));
  const relative = path.relative(root, realpath(cwd));
  return !relative.startsWith("..") && !path.isAbsolute(relative);
}
