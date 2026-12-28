import { createHmac, timingSafeEqual } from "node:crypto";

import { sql } from "@payloadcms/db-postgres";
import { type AuthChallengePurpose } from "@repo/schema/auth/auth-challenge";
import { type PayloadRequest } from "payload";
import { match, P } from "ts-pattern";

import { cmsEnv, postgresTransaction } from "@/shared/lib";

const MAX_CHALLENGE_ATTEMPTS = 5;

type SignInPurpose = "login" | "set-password";

/** `sessionVersion` makes a token worthless as soon as the password or the phone changes. */
type VerificationPayload = {
  expiresAt: number;
  purpose: SignInPurpose;
  sessionVersion: number;
  userId: number;
};

function digest(value: string): string {
  return createHmac("sha256", cmsEnv.payloadSecret)
    .update(value)
    .digest("base64url");
}

/** The stored hash of a code; a challenge matches when the check recomputes the same value. */
export function challengeCodeHash(challengeToken: string, code: string): string {
  return digest(`${challengeToken}:${code}`);
}

export function matchesChallengeDigest(value: string, expected: string): boolean {
  const actualBuffer = Buffer.from(digest(value));
  const expectedBuffer = Buffer.from(expected);

  return (
    actualBuffer.length === expectedBuffer.length &&
    timingSafeEqual(actualBuffer, expectedBuffer)
  );
}

export function signVerificationToken(payload: VerificationPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");

  return `${encoded}.${digest(encoded)}`;
}

export function readVerificationToken(token: string): VerificationPayload | null {
  const [encoded, signature] = token.split(".");

  if (!encoded || !signature || !matchesChallengeDigest(encoded, signature)) return null;
  try {
    const value = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<VerificationPayload>;

    if (
      typeof value.expiresAt !== "number" ||
      typeof value.userId !== "number" ||
      typeof value.sessionVersion !== "number" ||
      (value.purpose !== "login" && value.purpose !== "set-password") ||
      value.expiresAt <= Date.now()
    )
      return null;

    return value as VerificationPayload;
  } catch {
    return null;
  }
}

export function challengePurpose(purpose: SignInPurpose) {
  return purpose === "set-password"
    ? ("reset-password" as const)
    : ("login" as const);
}

/**
 * What the public sign-in may do with a code of this purpose; null for the codes of a signed-in customer. Taking one
 * of those would let a phone or password change end in a sign-in or a password reset.
 */
export function signInPurpose(purpose: AuthChallengePurpose | null | undefined): SignInPurpose | null {
  return match(purpose)
    .with("login", () => "login" as const)
    .with("reset-password", () => "set-password" as const)
    .with(P.union("change-phone", "confirm-identity", P.nullish), () => null)
    .exhaustive();
}

/**
 * Counts one code attempt in a single statement, so parallel requests
 * cannot pass the limit. Returns `false` when the limit is already reached.
 * Exported for the integration test; not part of the module surface.
 */
export async function consumeChallengeAttempt(
  req: PayloadRequest,
  challengeId: number,
): Promise<boolean> {
  const counted = await postgresTransaction(req).execute<{ id: number }>(sql`
    UPDATE auth_challenges
    SET attempts = attempts + 1, updated_at = now()
    WHERE id = ${challengeId} AND attempts < ${MAX_CHALLENGE_ATTEMPTS}
    RETURNING id
  `);

  return counted.rows.length === 1;
}

/** Uses the code up in a single statement, so it is good once. Returns `false` when it was used or is too old. */
export async function consumeChallenge(req: PayloadRequest, challengeId: number): Promise<boolean> {
  const consumed = await postgresTransaction(req).execute<{ id: number }>(sql`
    UPDATE auth_challenges
    SET consumed_at = now(), updated_at = now()
    WHERE id = ${challengeId}
      AND consumed_at IS NULL
      AND expires_at > now()
    RETURNING id
  `);

  return consumed.rows.length === 1;
}
