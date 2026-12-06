import { authReturnParam, getSafeReturnUrl } from "./auth-return-url.util";

/** An auth page URL that returns to `returnTo` afterwards; a path that is not local becomes `/`. Safe on server and client. */
export function withAuthReturn(authPath: string, returnTo: string): string {
  return `${authPath}?${authReturnParam}=${encodeURIComponent(getSafeReturnUrl(returnTo) ?? "/")}`;
}

/** The login page URL that returns to `returnTo`; a path that is not local becomes `/`. */
export function loginRedirect(returnTo: string): string {
  return withAuthReturn("/auth", returnTo);
}
