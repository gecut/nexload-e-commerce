type RequestCookie = { name: string; value: string };

// Cookie names set by apps/api (`apps/api/src/shared/lib/session-cookie.util.ts`); the legacy names stay until the API stops reading them.
const sessionCookieNames = new Set(["nexload_session", "nexload_sid"]);
const forwardedCookieNames = new Set([...sessionCookieNames, "nexload_gid", "nexload_guest_session"]);

/** True when a session cookie is present. Presence only: the API decides whether the session is valid. */
export function hasSessionCookie(cookies: readonly RequestCookie[]): boolean {
  return cookies.some((cookie) => sessionCookieNames.has(cookie.name));
}

/** The `cookie` header a server-side API call forwards, or `null` when the visitor has no session or guest cookie. */
export function forwardedCookieHeader(cookies: readonly RequestCookie[]): string | null {
  const forwarded = cookies
    .filter((cookie) => forwardedCookieNames.has(cookie.name))
    .map((cookie) => `${cookie.name}=${cookie.value}`);

  return forwarded.length > 0 ? forwarded.join("; ") : null;
}
