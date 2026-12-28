export const PNG_SIGNATURE = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
export const JPEG_SIGNATURE = [0xFF, 0xD8, 0xFF];

/** The bytes of an ASCII text, for a signature that is readable. */
export function ascii (text: string): number[] {
  return Array.from(text, (character) => character.charCodeAt(0));
}

/** True when the file has the signature at `offset`. The name and the declared type of an upload prove nothing. */
export function hasSignature (bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  return offset + signature.length <= bytes.byteLength
    && signature.every((byte, index) => bytes[offset + index] === byte);
}
