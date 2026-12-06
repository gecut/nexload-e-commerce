import { createHmac, timingSafeEqual } from "node:crypto";

import { sql } from "@payloadcms/db-postgres";
import { type PayloadRequest } from "payload";

import { cmsEnv, postgresTransaction } from "@/shared/lib";

const MAX_CHALLENGE_ATTEMPTS = 5;

type VerificationPayload = {
  expiresAt: number;
  purpose: "login" | "set-password";
  userId: number;
};

function digest(value: string): string {
  return createHmac("sha256", cmsEnv.payloadSecret)
    .update(value)
    .digest("base64url");
}

/** The stored hash of a login code; a challenge matches when `verifyOtp` recomputes the same value. */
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
      (value.purpose !== "login" && value.purpose !== "set-password") ||
      value.expiresAt <= Date.now()
    )
      return null;

    return value as VerificationPayload;
  } catch {
    return null;
  }
}

export function challengePurpose(purpose: "login" | "set-password") {
  return purpose === "set-password"
    ? ("reset-password" as const)
    : ("login" as const);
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
