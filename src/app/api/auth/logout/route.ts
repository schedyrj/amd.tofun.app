import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiBase, TOKEN_COOKIE } from "@/lib/session";

export async function POST() {
  const jar = await cookies();
  const token = jar.get(TOKEN_COOKIE)?.value;

  if (token) {
    await fetch(`${apiBase()}/auth/logout`, {
      method: "POST",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store",
    }).catch(() => null);
  }

  const res = NextResponse.json({ success: true, data: null });
  res.cookies.delete(TOKEN_COOKIE);
  return res;
}
