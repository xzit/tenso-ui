import { isExpired, loadCredentials } from "./credentials.js";
import { DEFAULT_TEMPLATE, REGISTRY_ENV } from "./registry-client.js";

/** An API key for the tenso/ui account, for people, CI and agents. */
export const API_KEY_ENV = "TENSO_API_KEY";

/**
 * The tenso/ui site the account belongs to: ui.tenso.co, or the origin of
 * TENSO_REGISTRY_URL when it points at another server over http(s), so a
 * local build can be tested. A registry from wireframe.json never counts,
 * since a project's config must not be able to collect your token.
 */
export function authOrigin(): string {
  const override = process.env[REGISTRY_ENV];
  if (override && /^https?:\/\//.test(override)) return new URL(override.replace("{name}", "index")).origin;
  return new URL(DEFAULT_TEMPLATE).origin;
}

/** Whether there is a way to ask for Pro items: an API key or an unexpired sign-in. */
export function hasProAccess(): boolean {
  if (process.env[API_KEY_ENV]) return true;
  const credentials = loadCredentials();
  return Boolean(credentials && !isExpired(credentials));
}

/**
 * Headers that identify the account, only for a URL on the tenso/ui site.
 * TENSO_API_KEY wins over a saved session.
 */
export function authHeaders(url: string): Record<string, string> {
  if (new URL(url).origin !== authOrigin()) return {};
  const apiKey = process.env[API_KEY_ENV];
  if (apiKey) return { "x-api-key": apiKey };
  const credentials = loadCredentials();
  if (credentials && !isExpired(credentials)) return { Authorization: `Bearer ${credentials.access_token}` };
  return {};
}
