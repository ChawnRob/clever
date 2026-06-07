import net from "node:net";
import { lookup } from "node:dns/promises";
import type { Connection } from "@workspace/db";
import { decryptJson } from "./crypto";

export interface StoredCredentials {
  apiKey?: string;
}

export interface ProxyResult {
  ok: boolean;
  data?: unknown;
  error?: string | null;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

function getCredentials(connection: Connection): StoredCredentials {
  return decryptJson<StoredCredentials>(connection.credentialsEncrypted) ?? {};
}

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Returns true if an IP address falls in a range that must never be reachable
 * from the server (loopback, private, link-local, CGNAT, cloud metadata, etc.).
 */
function isBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local + 169.254.169.254 metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast + reserved
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (lower.startsWith("fe80")) return true; // link-local
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // unique local
    const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isBlockedIp(mapped[1]);
    return false;
  }
  return true; // unknown format -> block
}

/**
 * Guards against SSRF: only http/https, and the target host must not resolve to
 * a private/internal address. Throws if the URL is not allowed.
 */
async function assertSafeUrl(rawUrl: string): Promise<void> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http and https URLs are allowed");
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(hostname)) {
    if (isBlockedIp(hostname)) throw new Error("Target address is not allowed");
    return;
  }
  if (/^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i.test(hostname)) {
    throw new Error("Target host is not allowed");
  }
  const records = await lookup(hostname, { all: true });
  if (records.length === 0) throw new Error("Could not resolve host");
  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new Error("Target resolves to a private address");
    }
  }
}

async function timedFetch(
  url: string,
  init: RequestInit,
): Promise<Response> {
  await assertSafeUrl(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      redirect: "error",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export interface HealthResult {
  reachable: boolean;
  statusCode: number | null;
  latencyMs: number | null;
  detail: string | null;
}

/**
 * Server-side reachability check. Never exposes credentials to the client.
 */
export async function checkHealth(connection: Connection): Promise<HealthResult> {
  const base = normalizeBaseUrl(connection.baseUrl);
  const creds = getCredentials(connection);
  const headers = buildHeaders(connection.kind, creds);
  const started = Date.now();
  try {
    const res = await timedFetch(base, { method: "GET", headers });
    return {
      reachable: res.ok || res.status < 500,
      statusCode: res.status,
      latencyMs: Date.now() - started,
      detail: res.ok ? "OK" : `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      reachable: false,
      statusCode: null,
      latencyMs: null,
      detail: err instanceof Error ? err.message : "Unreachable",
    };
  }
}

function buildHeaders(
  kind: string,
  creds: StoredCredentials,
): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (!creds.apiKey) return headers;
  switch (kind) {
    case "n8n":
      headers["X-N8N-API-KEY"] = creds.apiKey;
      break;
    default:
      headers["Authorization"] = `Bearer ${creds.apiKey}`;
      break;
  }
  return headers;
}

/**
 * Predefined starter actions executed entirely server-side. All instance
 * traffic goes through here so credentials never reach the browser.
 */
export async function runAction(
  connection: Connection,
  action: string,
  params: Record<string, unknown>,
): Promise<ProxyResult> {
  const base = normalizeBaseUrl(connection.baseUrl);
  const creds = getCredentials(connection);
  const headers = buildHeaders(connection.kind, creds);

  try {
    switch (connection.kind) {
      case "ollama":
        return await runOllamaAction(base, headers, action, params);
      case "n8n":
        return await runN8nAction(base, headers, action, params);
      default:
        return { ok: false, error: `Unknown instance kind: ${connection.kind}` };
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Action failed",
    };
  }
}

async function runOllamaAction(
  base: string,
  headers: Record<string, string>,
  action: string,
  params: Record<string, unknown>,
): Promise<ProxyResult> {
  switch (action) {
    case "list-models": {
      const res = await timedFetch(`${base}/api/tags`, {
        method: "GET",
        headers,
      });
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      return { ok: true, data: await res.json() };
    }
    case "generate": {
      const model = typeof params.model === "string" ? params.model : undefined;
      const prompt =
        typeof params.prompt === "string" ? params.prompt : undefined;
      if (!model || !prompt) {
        return { ok: false, error: "model and prompt are required" };
      }
      const res = await timedFetch(`${base}/api/generate`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ model, prompt, stream: false }),
      });
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      return { ok: true, data: await res.json() };
    }
    default:
      return { ok: false, error: `Unknown ollama action: ${action}` };
  }
}

async function runN8nAction(
  base: string,
  headers: Record<string, string>,
  action: string,
  _params: Record<string, unknown>,
): Promise<ProxyResult> {
  switch (action) {
    case "list-workflows": {
      const res = await timedFetch(`${base}/api/v1/workflows`, {
        method: "GET",
        headers,
      });
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      return { ok: true, data: await res.json() };
    }
    case "list-executions": {
      const res = await timedFetch(`${base}/api/v1/executions?limit=10`, {
        method: "GET",
        headers,
      });
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      return { ok: true, data: await res.json() };
    }
    default:
      return { ok: false, error: `Unknown n8n action: ${action}` };
  }
}
