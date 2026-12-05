import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// AES-256-GCM box for a secret stored in the database: "v1.<iv>.<tag>.<ciphertext>", base64url parts.
const VERSION = "v1";
const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;
const MASK = "••••";
const MASK_VISIBLE = 4;
const MASK_MIN_LENGTH = 8;

const deriveKey = (keyMaterial: string): Buffer => createHash("sha256").update(keyMaterial, "utf8")
  .digest();

export function sealSecret(plain: string, keyMaterial: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, deriveKey(keyMaterial), iv);
  const ciphertext = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);

  return [VERSION, iv, cipher.getAuthTag(), ciphertext]
    .map((part) => (typeof part === "string" ? part : part.toString("base64url")))
    .join(".");
}

/** Returns `null` for a malformed, tampered or wrongly keyed value. */
export function openSecret(sealed: string, keyMaterial: string): string | null {
  const parts = sealed.split(".");

  if (parts.length !== 4 || parts[0] !== VERSION) return null;
  const [iv, tag, ciphertext] = parts.slice(1).map((part) => Buffer.from(part, "base64url"));

  if (iv?.length !== IV_BYTES || tag?.length !== TAG_BYTES || !ciphertext) return null;
  try {
    const decipher = createDecipheriv(ALGORITHM, deriveKey(keyMaterial), iv);

    decipher.setAuthTag(tag);

    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  } catch {
    // Authentication failed: the value was tampered with or sealed with another key.
    return null;
  }
}

export function maskSecret(plain: string): string {
  return plain.length < MASK_MIN_LENGTH ? MASK : `${MASK}${plain.slice(-MASK_VISIBLE)}`;
}

export function isMaskedSecret(value: string): boolean {
  return value.startsWith(MASK) && value.length <= MASK.length + MASK_VISIBLE;
}
