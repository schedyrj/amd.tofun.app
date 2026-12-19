import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { apiBase, cookieOptions, TOKEN_COOKIE } from "@/lib/session";

/**
 * Every call the panel makes goes through here: the token stays in an
 * httpOnly cookie, the browser never sees it, and the API needs no CORS.
 *
 * An expired token is refreshed once (the API allows it inside
 * JWT_REFRESH_TTL and re-checks that the account is still an admin), the
 * cookie is replaced, and the original request is retried.
 */
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

async function forward(req: NextRequest, path: string, token: string | undefined, body: ArrayBuffer | undefined) {
  const url = `${apiBase()}/${path}${req.nextUrl.search}`;
  const headers: Record<string, string> = { Accept: req.headers.get("accept") ?? "application/json" };
  const contentType = req.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;
  if (token) headers.Authorization = `Bearer ${token}`;
  headers["Accept-Language"] = "az";

  return fetch(url, { method: req.method, headers, body, cache: "no-store", redirect: "manual" });
}

async function refresh(token: string): Promise<string | null> {
  try {
    const res = await fetch(`${apiBase()}/auth/refresh`, {
      method: "POST",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data?.access_token ?? null;
  } catch {
    return null;
  }
}

async function handle(req: NextRequest, ctx: Ctx) {
  const { path: segments } = await ctx.params;
  const path = segments.map(encodeURIComponent).join("/");
  const jar = await cookies();
  let token = jar.get(TOKEN_COOKIE)?.value;
  const body = ["GET", "HEAD"].includes(req.method) ? undefined : await req.arrayBuffer();

  let upstream: Response;
  try {
    upstream = await forward(req, path, token, body);
  } catch {
    return NextResponse.json(
      { success: false, data: null, error: { code: "API_UNREACHABLE", message: "ToFun API-yə qoşulmaq mümkün olmadı.", details: {} } },
      { status: 502 },
    );
  }

  let renewed: string | null = null;
  if (upstream.status === 401 && token) {
    renewed = await refresh(token);
    if (renewed) {
      token = renewed;
      upstream = await forward(req, path, token, body);
    }
  }

  const headers = new Headers();
  for (const name of ["content-type", "content-disposition", "content-length", "cache-control", "x-content-type-options"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }

  const res = new NextResponse(upstream.body, { status: upstream.status, headers });
  if (renewed) res.cookies.set(TOKEN_COOKIE, renewed, cookieOptions());
  if (upstream.status === 401) res.cookies.delete(TOKEN_COOKIE);
  return res;
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE, handle as PATCH };
