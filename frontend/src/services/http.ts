// HTTP client for the external Pahuncho backend (FastAPI). Bearer token + one refresh retry on 401.
import { config } from "../config";
import { storage } from "../utils/storage";
import { uploadForm } from "../utils/upload";

const ACCESS = "pahuncho.access_token";
const REFRESH = "pahuncho.refresh_token";

export class ApiError extends Error {
  status: number;
  body: any;
  constructor(message: string, status: number, body?: any) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;

export const tokens = {
  async load() {
    accessToken = (await storage.secureGet<string | null>(ACCESS, null)) ?? null;
    return accessToken;
  },
  async save(access: string, refresh?: string) {
    accessToken = access;
    await storage.secureSet(ACCESS, access);
    if (refresh) await storage.secureSet(REFRESH, refresh);
  },
  async clear() {
    accessToken = null;
    await storage.secureRemove(ACCESS);
    await storage.secureRemove(REFRESH);
  },
  get access() {
    return accessToken;
  },
};

async function doRefresh(): Promise<boolean> {
  const refresh = await storage.secureGet<string | null>(REFRESH, null);
  if (!refresh) return false;
  try {
    const r = await fetch(`${config.apiUrl}/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
    });
    if (!r.ok) return false;
    const d = await r.json();
    await tokens.save(d.access_token, d.refresh_token);
    return true;
  } catch {
    return false;
  }
}

export async function request<T>(
  path: string,
  opts: { method?: string; body?: any; query?: Record<string, any> } = {},
  retried = false,
): Promise<T> {
  const qs = opts.query
    ? "?" +
      Object.entries(opts.query)
        .filter(([, v]) => v !== undefined && v !== null && v !== "")
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join("&")
    : "";
  let r: Response;
  try {
    r = await fetch(`${config.apiUrl}${path}${qs}`, {
      method: opts.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach Pahuncho servers. Check your internet connection.", 0);
  }
  if (r.status === 401 && !retried && path !== "/v1/auth/refresh") {
    refreshing ??= doRefresh().finally(() => (refreshing = null));
    if (await refreshing) return request<T>(path, opts, true);
    await tokens.clear();
  }
  const body = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(body?.detail || body?.message || `Request failed (${r.status})`, r.status, body);
  return body as T;
}

export async function upload<T>(path: string, file: { uri: string; name: string; type: string }, fields: Record<string, string>) {
  const r = await uploadForm(`${config.apiUrl}${path}`, file, fields, accessToken ? { Authorization: `Bearer ${accessToken}` } : {});
  const body = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(body?.detail || `Upload failed (${r.status})`, r.status, body);
  return body as T;
}
