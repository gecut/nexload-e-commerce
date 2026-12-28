const placeholder = ":id";

/** What a path segment looks like when it is an id, a secret or personal data. Slugs of public pages match none. */
const privateShapes: readonly RegExp[] = [
  // A number, with the signs and spaces of a phone number, in any script.
  /^[+\s-]*\p{Nd}[\p{Nd}\s-]*$/u,
  // A phone, card or national number inside other text.
  /\p{Nd}{10}/u,
  // An email address.
  /@/,
  // An order number, such as NX-00000042.
  /^[A-Z]+-\d+$/,
  // A UUID, then a longer hexadecimal id.
  /[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}/i,
  /^[\da-f]{16,}$/i,
  // A token: long, with capitals and digits together. Slugs have no capitals.
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)[\w.~-]{20,}$/,
];

function decoded(segment: string): null | string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

function cleanSegment(segment: string, previous: string | undefined): string {
  // The page number of a listing is the one public number in a path.
  if (previous === "page" && /^\d{1,4}$/.test(segment)) return segment;
  const text = decoded(segment);

  return text === null || privateShapes.some((shape) => shape.test(text)) ? placeholder : segment;
}

/**
 * An address without personal data: of the shop, the path without its query, with ids and tokens as `:id`; of another
 * site, its origin alone. An address that cannot be read becomes empty.
 */
export function cleanAddress(address: string, shopOrigin: string): string {
  if (address === "" || !URL.canParse(address, shopOrigin)) return "";
  const url = new URL(address, shopOrigin);

  if (url.origin !== shopOrigin) return /^https?:$/.test(url.protocol) ? url.origin : "";

  return url.pathname
    .split("/")
    .map((segment, index, segments) => cleanSegment(segment, segments[index - 1]))
    .join("/");
}

/** The preview of the panel: staff look at a draft there, and its address carries a token. */
export function isUntrackedPath(pathname: string): boolean {
  return pathname === "/preview" || pathname.startsWith("/preview/");
}

export function isUntrackedAddress(address: string, shopOrigin: string): boolean {
  return URL.canParse(address, shopOrigin) && isUntrackedPath(new URL(address, shopOrigin).pathname);
}
