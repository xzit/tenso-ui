import picocolors from "picocolors";

/**
 * Whether to color output written to `stream`. Same rules as picocolors,
 * minus its argv checks: picocolors turns colors on whenever argv holds
 * `--color`, and `tenso theme create --color blue` is a theme option, not a
 * request for colors, so piped output and agents got escape codes.
 */
export function colorSupport(
  stream: { isTTY?: boolean } = process.stdout,
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
): boolean {
  if (env.NO_COLOR) return false;
  return (
    Boolean(env.FORCE_COLOR) ||
    platform === "win32" ||
    (stream.isTTY === true && env.TERM !== "dumb") ||
    Boolean(env.CI)
  );
}

/** Colors for stdout. */
export const pc = picocolors.createColors(colorSupport());

/** Colors for stderr, which can be a terminal while stdout is piped (and the other way round). */
export const pcErr = picocolors.createColors(colorSupport(process.stderr));
