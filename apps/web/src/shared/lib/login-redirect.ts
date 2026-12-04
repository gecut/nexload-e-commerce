import { authReturnParam, getSafeReturnUrl } from "@/modules/auth/server";

/** The login page URL that returns to `returnTo`; a path that is not local becomes `/`. */
export function loginRedirect(returnTo: string): string {
  return `/auth?${authReturnParam}=${encodeURIComponent(getSafeReturnUrl(returnTo) ?? "/")}`;
}
