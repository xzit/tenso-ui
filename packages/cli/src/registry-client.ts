import { readFileSync } from "node:fs";
import { setImmediate as nextTurn } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import {
  parseRegistryIndex,
  parseRegistryItem,
  type RegistryIndexEntry,
  type RegistryItem,
  type TensoConfig,
} from "@tenso-ui/core";
import { authHeaders } from "./auth.js";

export const DEFAULT_NAMESPACE = "@tenso-ui";
export const DEFAULT_TEMPLATE = "https://ui.tenso.co/r/{name}.json";
/**
 * Overrides the "@tenso-ui" registry for every command, e.g.
 * TENSO_REGISTRY_URL=http://localhost:3000/r/{name}.json to test against a
 * local build of the docs site.
 */
export const REGISTRY_ENV = "TENSO_REGISTRY_URL";
export class RegistryAuthError extends Error {
  constructor(
    public itemName: string,
    public status: number,
  ) {
    super(
      status === 401
        ? proLockedMessage(itemName)
        : `"${itemName}" is a Pro block and your account has no tenso/ui Pro license for it.`,
    );
    this.name = "RegistryAuthError";
  }
}

/** Why a Pro block wasn't installed when there's no API key. */
export function proLockedMessage(itemName: string) {
  return `"${itemName}" is a Pro block: it needs a tenso/ui Pro license. Set TENSO_API_KEY to install it.`;
}

function registryTemplate(namespace: string, config: TensoConfig) {
  const override = process.env[REGISTRY_ENV];
  if (namespace === DEFAULT_NAMESPACE && override) {
    if (!override.includes("{name}")) {
      throw new Error(`${REGISTRY_ENV} must contain "{name}", e.g. http://localhost:3000/r/{name}.json`);
    }
    return override;
  }
  const template = config.registries[namespace] ?? (namespace === DEFAULT_NAMESPACE ? DEFAULT_TEMPLATE : undefined);
  if (!template) {
    throw new Error(`No registry configured for "${namespace}". Check the "registries" field in wireframe.json.`);
  }
  return template;
}

/**
 * Resolves "button" or "@acme/navbar-1" to a URL using the `registries` map
 * in wireframe.json. Supports http(s)://, file:// and local paths.
 */
export function resolveRegistryUrl(itemName: string, config: TensoConfig, opts: { pro?: boolean } = {}): string {
  let namespace = DEFAULT_NAMESPACE;
  let name = itemName;

  if (itemName.startsWith("@")) {
    const [ns, ...rest] = itemName.split("/");
    namespace = ns;
    name = rest.join("/");
  }

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
    throw new Error(`"${itemName}" isn't a valid item name.`);
  }

  // Pro items live under /r/pro/ on the tenso/ui registry, behind sign-in.
  const file = opts.pro && namespace === DEFAULT_NAMESPACE ? `pro/${name}` : name;
  return registryTemplate(namespace, config).replace("{name}", file);
}

export async function fetchRegistryItem(
  itemName: string,
  config: TensoConfig,
  opts: { pro?: boolean } = {},
): Promise<RegistryItem> {
  const url = resolveRegistryUrl(itemName, config, opts);
  const json = await fetchJson(url, itemName);
  try {
    return parseRegistryItem(json);
  } catch {
    throw new Error(`Item "${itemName}" doesn't match the expected registry schema (${url}).`);
  }
}

export async function fetchRegistryIndex(
  config: TensoConfig,
  namespace = DEFAULT_NAMESPACE,
): Promise<RegistryIndexEntry[]> {
  const url = registryTemplate(namespace, config).replace("{name}", "index");
  const json = await fetchJson(url, "index");
  try {
    return parseRegistryIndex(json);
  } catch {
    throw new Error(`The registry index doesn't match the expected schema (${url}).`);
  }
}

/**
 * Names of the Pro items in the tenso/ui registry, read from its index, so
 * they're fetched from the Pro route. Empty when the index can't be read: the
 * items are then asked for at the public route, as before.
 */
export async function fetchProItemNames(config: TensoConfig): Promise<Set<string>> {
  try {
    const index = await fetchRegistryIndex(config, DEFAULT_NAMESPACE);
    return new Set(index.filter((entry) => entry.pro).map((entry) => entry.name));
  } catch {
    return new Set();
  }
}

/**
 * The registry's full name → id map (ids.json), retired items included.
 * Used to name an id from a page preset that is no longer in the index.
 * Registries without one return an empty map.
 */
export async function fetchRegistryIds(
  config: TensoConfig,
  namespace = DEFAULT_NAMESPACE,
): Promise<Record<string, number>> {
  try {
    const json = await fetchJson(registryTemplate(namespace, config).replace("{name}", "ids"), "ids");
    return Object.fromEntries(
      Object.entries(json as Record<string, unknown>).filter(
        (entry): entry is [string, number] => typeof entry[1] === "number",
      ),
    );
  } catch {
    return {};
  }
}

async function fetchJson(url: string, itemName: string): Promise<unknown> {
  const raw = await fetchText(url, itemName);
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`The registry returned invalid JSON for "${itemName}" (${url}).`);
  }
}

/** Codes of a connection the server closed, as opposed to one that never opened (ECONNREFUSED, ENOTFOUND…). */
const CLOSED_CONNECTION = new Set(["ECONNRESET", "EPIPE", "UND_ERR_SOCKET"]);

/**
 * fetch keeps connections open to reuse them, but installing packages blocks
 * the process (spawnSync), so a connection the server closed meanwhile still
 * looks open. Two turns of the event loop let Node see the close and open a new
 * one. A close can still cross with the request or cut its answer, so it's sent
 * once more: every request here is a read.
 */
async function fetchWithRetry(url: string): Promise<{ res: Response; body: string }> {
  await nextTurn();
  await nextTurn();
  const request = async () => {
    const res = await fetch(url, { headers: authHeaders(url) });
    return { res, body: await res.text() };
  };
  try {
    return await request();
  } catch (error) {
    const code = (error as { cause?: { code?: string } }).cause?.code;
    if (!code || !CLOSED_CONNECTION.has(code)) throw error;
    return request();
  }
}

async function fetchText(url: string, itemName: string): Promise<string> {
  if (url.startsWith("file://")) {
    return readLocal(fileURLToPath(url), itemName);
  }

  if (url.startsWith("http://") || url.startsWith("https://")) {
    // The account token only goes to the tenso/ui registry, never to third-party registries.
    let res: Response;
    let body: string;
    try {
      ({ res, body } = await fetchWithRetry(url));
    } catch (error) {
      // fetch only says "fetch failed"; the cause has the code (ECONNREFUSED, ENOTFOUND…).
      const cause = (error as { cause?: { code?: string; message?: string } }).cause;
      const reason = cause?.code ?? cause?.message ?? (error as Error).message;
      throw new Error(`Couldn't reach ${url} (${reason}). Check your connection, or TENSO_REGISTRY_URL if you set it.`);
    }
    if (res.status === 401 || res.status === 402 || res.status === 403) {
      throw new RegistryAuthError(itemName, res.status);
    }
    if (res.status === 404) {
      throw new Error(`"${itemName}" doesn't exist in the registry (${url}).`);
    }
    if (!res.ok) {
      throw new Error(`Couldn't download ${url} (HTTP ${res.status})`);
    }
    // A registry that moved or isn't deployed often answers with a redirect to an HTML page.
    if ((res.headers.get("content-type") ?? "").includes("text/html")) {
      const where = res.redirected ? `${url} redirected to ${res.url}, which` : url;
      throw new Error(`${where} returned an HTML page, not a registry item. Check the registry URL.`);
    }
    return body;
  }

  return readLocal(url, itemName);
}

function readLocal(filePath: string, itemName: string) {
  try {
    return readFileSync(filePath, "utf-8");
  } catch {
    throw new Error(`"${itemName}" doesn't exist in the registry (${filePath}).`);
  }
}
