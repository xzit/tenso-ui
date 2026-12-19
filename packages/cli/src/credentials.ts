import { existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync, chmodSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

/** Where the CLI keeps a saved session. TENSO_HOME moves it, e.g. for tests. */
function tensoDir() {
  return process.env.TENSO_HOME ?? path.join(homedir(), ".tenso");
}

function credentialsPath() {
  return path.join(tensoDir(), "credentials.json");
}

export interface Credentials {
  /** Session token, sent as a Bearer token. */
  access_token: string;
  refresh_token?: string;
  /** Epoch ms when access_token expires. */
  expires_at: number;
  email?: string;
}

export function loadCredentials(): Credentials | null {
  const file = credentialsPath();
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf-8"));
  } catch {
    return null;
  }
}

export function saveCredentials(creds: Credentials) {
  const file = credentialsPath();
  mkdirSync(tensoDir(), { recursive: true });
  writeFileSync(file, JSON.stringify(creds, null, 2), { encoding: "utf-8", mode: 0o600 });
  // Session tokens: owner read/write only.
  try {
    chmodSync(file, 0o600);
  } catch {
    // chmod can fail on Windows, where it isn't critical.
  }
}

export function clearCredentials() {
  const file = credentialsPath();
  if (existsSync(file)) unlinkSync(file);
}

export function isExpired(creds: Credentials, skewSeconds = 60): boolean {
  return Date.now() >= creds.expires_at - skewSeconds * 1000;
}
