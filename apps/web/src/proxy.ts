import { type NextRequest, NextResponse } from "next/server";

import { loginRedirect } from "@/shared/lib/login-redirect";
import { hasSessionCookie } from "@/shared/lib/session-cookies";

/**
 * Sends a visitor without a session cookie to the login page with a 307 before any rendering.
 * It checks presence only and makes no network call: `requireSession()` in the route handles a revoked session.
 */
export function proxy(request: NextRequest) {
  if (hasSessionCookie(request.cookies.getAll())) return NextResponse.next();
  const { pathname, search } = request.nextUrl;

  return NextResponse.redirect(new URL(loginRedirect(`${pathname}${search}`), request.url));
}

export const config = {
  matcher: ["/profile/:path*", "/checkout"],
};
