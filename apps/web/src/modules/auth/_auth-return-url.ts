/** Query parameter that carries the path to return to after sign-in. */
export const authReturnParam = "return";

export function getSafeReturnUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();

  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("\\")) {
    return trimmed;
  }

  return null;
}
