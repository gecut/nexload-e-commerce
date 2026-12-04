import { z } from "zod";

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
    (value) => value === "" || HOST_NAME.test(value), { message: "Expected an empty value or a bare host name such as kolahatbox.ir", }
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

function serialize (input: { domain: string; maxAgeSeconds: number; name: string; secure: boolean; value: string }): string {
  return [
    `${input.name}=${encodeURIComponent(input.value)}`,
    `Max-Age=${input.maxAgeSeconds}`,
    "Path=/",
    ...(input.domain ? [`Domain=${input.domain}`] : []),
    "HttpOnly",
    ...(input.secure ? ["Secure"] : []),
    "SameSite=Lax",
  ].join("; ");
}

export function setCookieHeaders (input: { domain: string; maxAgeSeconds: number; name: string; secure: boolean; value: string }): string[] {
  return [serialize(input)];
}

export function clearCookieHeaders (input: { domain: string; name: string; secure: boolean }): string[] {
  return [serialize({ ...input, maxAgeSeconds: 0, value: "", })];
}
