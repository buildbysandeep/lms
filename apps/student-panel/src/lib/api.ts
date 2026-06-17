import { cookies } from "next/headers";
import { API_URL, AUTH_COOKIE } from "./env";

export class ApiError extends Error {
  status: number;
  code?: string;
  data?: unknown;
  constructor(status: number, message: string, code?: string, data?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export async function readToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(AUTH_COOKIE)?.value ?? null;
}

type FetchOptions = RequestInit & {
  token?: string | null;
  noAuth?: boolean;
};

export async function apiFetch<T = unknown>(path: string, opts: FetchOptions = {}): Promise<T> {
  const { token: explicitToken, noAuth, headers, ...init } = opts;
  const token = noAuth ? null : explicitToken ?? (await readToken());
  const hasBody = init.body !== undefined && init.body !== "";

  const res = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
    ...init,
    headers: {
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
  });

  const text = await res.text();
  const data = text ? safeJson(text) : null;

  if (!res.ok) {
    const errField =
      data && typeof data === "object" && "error" in data
        ? (data as { error: unknown }).error
        : undefined;
    const messageField =
      data && typeof data === "object" && "message" in data
        ? (data as { message: unknown }).message
        : undefined;
    const msg =
      (typeof messageField === "string" && messageField) ||
      (typeof errField === "string" && errField) ||
      res.statusText ||
      "Request failed";
    const codeField =
      data && typeof data === "object" && "code" in data
        ? (data as { code: unknown }).code
        : undefined;
    const code = typeof codeField === "string" ? codeField : undefined;
    throw new ApiError(res.status, msg, code, data);
  }
  return data as T;
}

function safeJson(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}

export async function apiGet<T>(path: string, opts: FetchOptions = {}): Promise<T> {
  return apiFetch<T>(path, { ...opts, method: "GET" });
}

export async function apiPost<T>(path: string, body?: unknown, opts: FetchOptions = {}): Promise<T> {
  // Always send a JSON body ({} when none) so Fastify's JSON parser doesn't
  // reject the request with FST_ERR_CTP_EMPTY_JSON_BODY for bodyless POSTs.
  return apiFetch<T>(path, {
    ...opts,
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });
}

export async function apiPatch<T>(path: string, body?: unknown, opts: FetchOptions = {}): Promise<T> {
  return apiFetch<T>(path, {
    ...opts,
    method: "PATCH",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export async function apiDelete<T>(path: string, opts: FetchOptions = {}): Promise<T> {
  return apiFetch<T>(path, { ...opts, method: "DELETE" });
}
