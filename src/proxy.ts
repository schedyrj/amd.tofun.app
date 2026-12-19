import { NextRequest, NextResponse } from "next/server";
import { TOKEN_COOKIE } from "@/lib/session";

/**
 * Pages need a session cookie; without one the admin lands on /login and
 * comes back to where they were going. Whether the token is still GOOD is the
 * API's call — /api/proxy refreshes or clears it.
 */
export function proxy(req: NextRequest) {
  const hasSession = Boolean(req.cookies.get(TOKEN_COOKIE)?.value);
  const { pathname, search } = req.nextUrl;

  if (pathname === "/login") {
    return hasSession ? NextResponse.redirect(new URL("/", req.url)) : NextResponse.next();
  }

  if (!hasSession) {
    const url = new URL("/login", req.url);
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api/|_next/|icon.svg|favicon.ico).*)"],
};
