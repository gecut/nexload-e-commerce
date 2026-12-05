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
