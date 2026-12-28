/** The longest token the CMS reads (contracts, `content.getLanding`). */
const tokenMaxLength = 1000;

/** The one token of the preview address, or null when it is missing, repeated or too long to be ours. */
export function previewTokenFromSearch(
  searchParams: Record<string, string | string[] | undefined>,
): null | string {
  const { token } = searchParams;

  return typeof token === "string" && token !== "" && token.length <= tokenMaxLength ? token : null;
}
