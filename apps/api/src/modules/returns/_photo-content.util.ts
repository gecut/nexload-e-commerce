import {
  ascii,
  hasSignature,
  JPEG_SIGNATURE,
  PNG_SIGNATURE
} from "@/shared/lib";

const RIFF = ascii("RIFF");
const WEBP = ascii("WEBP");
/** A RIFF file has its size in the bytes between the two marks. */
const WEBP_OFFSET = 8;

/** The type of a return photo by its first bytes; null when it is not a JPEG, a PNG or a WebP. */
export function photoMimeType (bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (hasSignature(bytes, JPEG_SIGNATURE)) return "image/jpeg";
  if (hasSignature(bytes, PNG_SIGNATURE)) return "image/png";

  return hasSignature(bytes, RIFF) && hasSignature(bytes, WEBP, WEBP_OFFSET) ? "image/webp" : null;
}
