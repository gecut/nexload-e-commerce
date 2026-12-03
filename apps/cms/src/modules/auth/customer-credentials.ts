import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;
const MAX_PASSWORD_ATTEMPTS = 5;
const PASSWORD_LOCK_MS = 15 * 60 * 1_000;

export async function hashCustomerPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scrypt(
    password, salt, KEY_LENGTH
  ) as Buffer;

  return `scrypt-v1$${salt.toString("base64url")}$${derived.toString("base64url")}`;
}

export async function verifyCustomerPassword(
  password: string,
  credential: string
): Promise<boolean> {
  const [
    version,
    encodedSalt,
    encodedHash
  ] = credential.split("$");

  if (version !== "scrypt-v1" || !encodedSalt || !encodedHash) return false;

  const expected = Buffer.from(
    encodedHash, "base64url"
  );

  if (expected.length !== KEY_LENGTH) return false;
  const actual = await scrypt(
    password,
    Buffer.from(encodedSalt, "base64url"),
    KEY_LENGTH
  ) as Buffer;

  return timingSafeEqual(
    actual, expected
  );
}

export function passwordAttemptState(
  currentAttempts: number,
  now: Date,
  succeeded = false
) {
  if (succeeded) {
    return {
      passwordFailedAttempts: 0,
      passwordLockUntil: null,
    };
  }

  const passwordFailedAttempts = currentAttempts + 1;

  return {
    passwordFailedAttempts,
    passwordLockUntil: passwordFailedAttempts >= MAX_PASSWORD_ATTEMPTS
      ? new Date(now.getTime() + PASSWORD_LOCK_MS).toISOString()
      : null,
  };
}
