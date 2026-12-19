/**
 * Server-only helpers for the admin session.
 *
 * The API token lives in an httpOnly cookie and never reaches the browser's
 * JavaScript: every request goes through /api/proxy, which reads the cookie
 * and calls the ToFun Business API with it.
 */
export const TOKEN_COOKIE = "tofun_admin_token";

/** How long the cookie lives — the API's refresh window (JWT_REFRESH_TTL, 14 days). */
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 14;

export function apiBase(): string {
  const url = process.env.TOFUN_API_URL ?? "http://127.0.0.1:8000";
  return `${url.replace(/\/+$/, "")}/api/v1/admin`;
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  };
}
