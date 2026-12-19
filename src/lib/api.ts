"use client";

import type { Paged } from "./types";

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public details: Record<string, unknown> = {},
  ) {
    super(message);
  }

  /** Laravel validation errors: `{ field: ["message"] }`. */
  get fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(this.details ?? {})) {
      if (Array.isArray(value) && typeof value[0] === "string") out[key] = value[0];
    }
    return out;
  }
}

interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown> & { message?: string };
  error?: { code: string; message: string; details?: Record<string, unknown> };
}

async function request<T>(method: string, path: string, body?: unknown): Promise<{ data: T; meta: Envelope<T>["meta"] }> {
  const res = await fetch(`/api/proxy/${path.replace(/^\/+/, "")}`, {
    method,
    headers: { Accept: "application/json", ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  let json: Envelope<T> | null = null;
  try {
    json = (await res.json()) as Envelope<T>;
  } catch {
    // not JSON — handled below
  }

  if (res.status === 401) {
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    }
  }

  if (!res.ok || !json || json.success === false) {
    throw new ApiError(
      json?.error?.code ?? "NETWORK_ERROR",
      json?.error?.message ?? (res.status >= 500 ? "Server cavab vermədi. Bir az sonra yenidən yoxlayın." : "Sorğu alınmadı."),
      res.status,
      (json?.error?.details as Record<string, unknown>) ?? {},
    );
  }

  return { data: json.data, meta: json.meta };
}

export const api = {
  get: <T,>(path: string) => request<T>("GET", path).then((r) => r.data),
  page: <T,>(path: string) => request<T[]>("GET", path).then((r) => ({ data: r.data, meta: r.meta as Paged<T>["meta"] })),
  send: <T,>(method: "POST" | "PUT" | "DELETE", path: string, body?: unknown) => request<T>(method, path, body),
};

export function qs(params: Record<string, string | number | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== "") sp.set(key, String(value));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/** URL for a stored file: private keys go through the admin file route. */
export function mediaHref(url: string | undefined | null): string | null {
  if (!url) return null;
  if (url.startsWith("admin-file:")) return `/api/proxy/files?path=${encodeURIComponent(url.slice("admin-file:".length))}`;
  return url;
}
