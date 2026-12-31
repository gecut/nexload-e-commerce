import * as z from "zod";

/** The customer session cookie: a signed session token, readable by every host under the cookie domain. */
export const SESSION_COOKIE = "nexload_sid";
/** The guest cart cookie: an anonymous session id. */
export const GUEST_COOKIE = "nexload_gid";
/** Host-only names from before the cookie domain; read as a fallback and cleared, never written. */
export const LEGACY_SESSION_COOKIE = "nexload_session";
export const LEGACY_GUEST_COOKIE = "nexload_guest_session";

export const SESSION_MAX_AGE_SECONDS = 604_800;
export const GUEST_MAX_AGE_SECONDS = 2_592_000;

const HOST_NAME = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/u;

/** `SESSION_COOKIE_DOMAIN`: empty (host-only) or a bare host name, because the value goes into `Set-Cookie` as is. */
export const sessionCookieDomainSchema = z.string()
  .trim()
  .refine(
    (value) => value === "" || HOST_NAME.test(value), { message: "Expected an empty value or a bare host name such as example.com", }
  )
  .default("");

function decode (value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** The first non-empty value of a cookie, or null. */
function readCookie (cookieHeader: string, name: string): string | null {
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");

    if (separator === -1 || part.slice(0, separator).trim() !== name) continue;
    const value = decode(part.slice(separator + 1).trim());

    if (value) return value;
  }

  return null;
}

function readWithFallback (cookieHeader: string | null, name: string, legacyName: string) {
  if (!cookieHeader) return null;
  const current = readCookie(cookieHeader, name);

  if (current) return { legacy: false, value: current, };
  const legacy = readCookie(cookieHeader, legacyName);

  return legacy ? { legacy: true, value: legacy, } : null;
}

export function readSessionToken (cookieHeader: string | null): { legacy: boolean; token: string } | null {
  const found = readWithFallback(cookieHeader, SESSION_COOKIE, LEGACY_SESSION_COOKIE);

  return found ? { legacy: found.legacy, token: found.value, } : null;
}

export function readGuestId (cookieHeader: string | null): { legacy: boolean; value: string } | null {
  return readWithFallback(cookieHeader, GUEST_COOKIE, LEGACY_GUEST_COOKIE);
}

/**
 * The readable companion of a cookie that scripts cannot read. It holds `1` and lives exactly as long, so the storefront
 * knows without a call whether there is a session or a guest cart to load. It proves nothing: the API never reads it.
 * `apps/web/src/shared/lib/visitor-hint.util.ts` reads it.
 */
export function hintCookieHeader (attributes: CookieAttributes, maxAgeSeconds: number): string {
  return setCookieHeader({ ...attributes, name: `${attributes.name}_set`, }, maxAgeSeconds > 0 ? "1" : "", maxAgeSeconds)
    .replace("; HttpOnly", "");
}

/** The scope of a cookie: every `Set-Cookie` of one name carries the same attributes, whatever its value. */
export type CookieAttributes = { domain: string; name: string; secure: boolean };

// oRPC's `setCookie` would emit the same attributes; this builder returns a plain string, so the attributes are pinned
// without an oRPC context, and the reader above keeps the first non-empty value, which `getCookie` does not.
export function setCookieHeader (attributes: CookieAttributes, value: string, maxAgeSeconds: number): string {
  return [
    `${attributes.name}=${encodeURIComponent(value)}`,
    `Max-Age=${maxAgeSeconds}`,
    "Path=/",
    ...(attributes.domain ? [`Domain=${attributes.domain}`] : []),
    "HttpOnly",
    ...(attributes.secure ? ["Secure"] : []),
    "SameSite=Lax",
  ].join("; ");
}

export function clearCookieHeader (attributes: CookieAttributes): string {
  return setCookieHeader(attributes, "", 0);
}
