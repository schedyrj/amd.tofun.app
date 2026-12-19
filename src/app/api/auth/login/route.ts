import { NextRequest, NextResponse } from "next/server";
import { apiBase, cookieOptions, TOKEN_COOKIE } from "@/lib/session";

export async function POST(req: NextRequest) {
  const body = await req.text();

  let upstream: Response;
  try {
    upstream = await fetch(`${apiBase()}/auth/login`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { success: false, data: null, error: { code: "API_UNREACHABLE", message: "ToFun API-yə qoşulmaq mümkün olmadı.", details: {} } },
      { status: 502 },
    );
  }

  const json = await upstream.json().catch(() => null);

  if (!upstream.ok || !json?.success) {
    return NextResponse.json(
      json ?? { success: false, data: null, error: { code: "LOGIN_FAILED", message: "Daxil olmaq alınmadı.", details: {} } },
      { status: upstream.status || 500 },
    );
  }

  // The token stays server-side; the browser only learns who signed in.
  const res = NextResponse.json({ success: true, data: { user: json.data.user } });
  res.cookies.set(TOKEN_COOKIE, json.data.access_token, cookieOptions());
  return res;
}
