/** Where to go after sign-in: the completion page for an incomplete profile, else the return url or the profile. */
export function authDestination({
  requiresProfileCompletion,
  returnUrl,
}: {
  requiresProfileCompletion: boolean;
  returnUrl: string | null;
}): string {
  if (requiresProfileCompletion) {
    return returnUrl
      ? `/auth/complete-profile?return=${encodeURIComponent(returnUrl)}`
      : "/auth/complete-profile";
  }

  return returnUrl ?? "/profile";
}

/** The page for a forgotten password, which goes to the return url afterwards. */
export function passwordResetHref(returnUrl: string | null): string {
  return returnUrl
    ? `/auth/reset-password?return=${encodeURIComponent(returnUrl)}`
    : "/auth/reset-password";
}

/** The sign-in page, which goes to the return url afterwards. */
export function signInHref(returnUrl: string | null): string {
  return returnUrl
    ? `/auth?return=${encodeURIComponent(returnUrl)}`
    : "/auth";
}
