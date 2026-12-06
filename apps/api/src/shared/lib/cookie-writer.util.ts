import { apiEnv } from "./env.constants";
import { clearCookieHeader, setCookieHeader } from "./session-cookie.util";

/** The response side of an oRPC call: `resHeaders` is optional on the plugin context (R-20). */
export type CookieTarget = { resHeaders?: Headers };

const domain = apiEnv.sessionCookieDomain;
const secure = apiEnv.nodeEnv === "production";

function appendCookie (target: CookieTarget, header: string) {
  target.resHeaders?.append(
    "set-cookie", header
  );
}

export function writeCookie (target: CookieTarget, name: string, value: string, maxAgeSeconds: number) {
  appendCookie(
    target, setCookieHeader(
      { domain, name, secure, }, value, maxAgeSeconds
    )
  );
}

/** Clears a host-only legacy name, which never had a `Domain`. */
export function clearLegacyCookie (target: CookieTarget, legacyName: string) {
  appendCookie(
    target, clearCookieHeader({ domain: "", name: legacyName, secure, })
  );
}

/** Clears the domain cookie and its host-only legacy name. */
export function clearCookie (target: CookieTarget, name: string, legacyName: string) {
  appendCookie(
    target, clearCookieHeader({ domain, name, secure, })
  );
  clearLegacyCookie(
    target, legacyName
  );
}
