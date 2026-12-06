/** Query parameter that carries the path to return to after sign-in. */
export const authReturnParam = "return";

const PLACEHOLDER_ORIGIN = "https://placeholder.invalid";

// The URL parser drops tabs and newlines, so "/\t/evil.com" would become the protocol-relative "//evil.com".
function hasControlCharacter(value: string): boolean {
  return [...value].some((character) => {
    const code = character.charCodeAt(0);

    return code <= 0x1F || code === 0x7F;
  });
}

/** The local path, query and fragment of `rawUrl`, or `null` when it could lead to another origin. */
export function getSafeReturnUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();

  if (!trimmed.startsWith("/") || hasControlCharacter(trimmed)) return null;
  let url: URL;

  try {
    url = new URL(trimmed, PLACEHOLDER_ORIGIN);
  } catch {
    // An unparsable value, such as "//[", is untrusted input with no safe path in it.
    return null;
  }
  if (url.origin !== PLACEHOLDER_ORIGIN) return null;
  // Dot segments resolve away, so "/.//evil.com" parses to the pathname "//evil.com", which a browser reads as another host.
  // The parser turns a backslash into "/", so this check also covers "/./" followed by a backslash.
  if (url.pathname.startsWith("//")) return null;

  return `${url.pathname}${url.search}${url.hash}`;
}
