import {
  createHmac,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";

import { sql } from "@payloadcms/db-postgres";
import { type cmsOperations } from "@repo/contracts/cms";
import {
  commitTransaction,
  initTransaction,
  killTransaction,
  type PayloadRequest,
} from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { cmsEnv } from "../../shared/lib/env.constants";
import { postgresTransaction } from "../../shared/lib/postgres-transaction.service";
import { sendPreparedSms } from "../sms/send-sms";
import { isUnderSmsDailyLimit } from "../sms/sms-daily-limit";
import { readSmsSettings } from "../sms/sms-settings";
import { buildSmsTokens } from "../sms/sms-tokens";
import {
  normalizeIranianPhone,
} from "./auth-policy";
import { requireCustomer } from "./customer-assertion.service";
import {
  hashCustomerPassword,
  passwordAttemptState,
  verifyCustomerPassword,
} from "./customer-credentials";
import { customerDisplayName, isCustomerProfileComplete } from "./customer-profile";
import { assertOutsideTransaction } from "./request-otp";
import { sendLoginCode } from "./send-login-code";
import { bumpSessionVersion } from "./session-version";

const MAX_CHALLENGE_ATTEMPTS = 5;

type AuthHandlers = CMSOperationHandlers<typeof cmsOperations>["auth"];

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

function matchesDigest(value: string, expected: string): boolean {
  const actualBuffer = Buffer.from(digest(value));
  const expectedBuffer = Buffer.from(expected);

  return (
    actualBuffer.length === expectedBuffer.length &&
    timingSafeEqual(actualBuffer, expectedBuffer)
  );
}

function signVerificationToken(payload: VerificationPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");

  return `${encoded}.${digest(encoded)}`;
}

function readVerificationToken(token: string): VerificationPayload | null {
  const [encoded, signature] = token.split(".");

  if (!encoded || !signature || !matchesDigest(encoded, signature)) return null;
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

function challengePurpose(purpose: "login" | "set-password") {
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

export const authHandlers: AuthHandlers = {
  async authenticatePassword({ errors, input, req }) {
    let phone: string;

    try {
      phone = normalizeIranianPhone(input.phone);
    } catch (error) {
      throw errors.BAD_REQUEST({ cause: error });
    }
    const customers = await req.payload.find({
      collection: "customers",
      depth: 0,
      limit: 1,
      overrideAccess: true,
      req,
      where: { phone: { equals: phone } },
    });
    const customer = customers.docs[0];

    if (
      !customer
      || customer.status !== "active"
      || !customer.passwordHash
      || (
        customer.passwordLockUntil
        && Date.parse(customer.passwordLockUntil) > Date.now()
      )
    ) {
      throw errors.UNAUTHORIZED();
    }

    const matches = await verifyCustomerPassword(
      input.password, customer.passwordHash
    );

    if (!matches) {
      await req.payload.update({
        collection: "customers",
        data: passwordAttemptState(
          customer.passwordFailedAttempts ?? 0,
          new Date()
        ),
        id: customer.id,
        overrideAccess: true,
        req,
      });
      throw errors.UNAUTHORIZED();
    }

    await req.payload.update({
      collection: "customers",
      data: passwordAttemptState(
        customer.passwordFailedAttempts ?? 0,
        new Date(),
        true
      ),
      id: customer.id,
      overrideAccess: true,
      req,
    });

    return {
      displayName: customerDisplayName(customer),
      phone: customer.phone,
      profileComplete: isCustomerProfileComplete(customer),
      sessionVersion: customer.sessionVersion,
      userId: customer.id,
    };
  },

  async requestOtp({ errors, input, req }) {
    // The login code is sent inline below and needs the create committed first.
    assertOutsideTransaction(req);
    let phone: string;

    try {
      phone = normalizeIranianPhone(input.phone);
    } catch (error) {
      throw errors.BAD_REQUEST({ cause: error });
    }

    const recent = await req.payload.count({
      collection: "auth-challenges",
      overrideAccess: false,
      req,
      where: {
        and: [
          { phone: { equals: phone } },
          { purpose: { equals: challengePurpose(input.purpose) } },
          {
            createdAt: {
              greater_than: new Date(Date.now() - 60_000).toISOString(),
            },
          },
        ],
      },
    });

    if (recent.totalDocs > 0) throw errors.RATE_LIMITED();

    const settings = await readSmsSettings(req);

    // A login code counts against the limit of every phone, admin phones included.
    if (!await isUnderSmsDailyLimit(req, settings, phone, { exemptAdminPhones: false, })) throw errors.RATE_LIMITED();

    const challengeToken = randomUUID();
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
    // No transaction wraps this create: it commits on its own, so the SMS below is sent after the commit.
    const challenge = await req.payload.create({
      collection: "auth-challenges",
      data: {
        attempts: 0,
        codeHash: challengeCodeHash(challengeToken, code),
        expiresAt,
        phone,
        purpose: challengePurpose(input.purpose),
        token: challengeToken,
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const delivery = await sendLoginCode(
      req,
      challenge.id,
      () => sendPreparedSms(settings, {
        key: "otp",
        recipient: phone,
        tokens: buildSmsTokens({ code, key: "otp", }),
      }),
      cmsEnv.nodeEnv,
    );

    return { challengeToken, delivery, expiresAt };
  },

  async revokeSessions({ errors, input, req }) {
    const customer = await requireCustomer(req, errors, input.customerId);

    return { sessionVersion: await bumpSessionVersion(req, customer.id) };
  },

  async setPassword({ errors, input, req }) {
    const verification = readVerificationToken(input.verificationToken);

    if (!verification || verification.purpose !== "set-password") {
      throw errors.UNAUTHORIZED();
    }

    const passwordHash = await hashCustomerPassword(input.password);
    // The new password and the end of every old session commit together.
    const started = await initTransaction(req);

    try {
      await req.payload.update({
        collection: "customers",
        data: {
          passwordChangedAt: new Date().toISOString(),
          passwordFailedAttempts: 0,
          passwordHash,
          passwordLockUntil: null,
        },
        id: verification.userId,
        overrideAccess: true,
        req,
        user: req.user,
      });
      const sessionVersion = await bumpSessionVersion(req, verification.userId);

      if (started) await commitTransaction(req);

      return { sessionVersion, userId: verification.userId };
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  async verifyOtp({ errors, input, req }) {
    let phone: string;

    try {
      phone = normalizeIranianPhone(input.phone);
    } catch (error) {
      throw errors.BAD_REQUEST({ cause: error });
    }
    const challenges = await req.payload.find({
      collection: "auth-challenges",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { token: { equals: input.challengeToken } },
          { phone: { equals: phone } },
          { consumedAt: { exists: false } },
        ],
      },
    });
    const challenge = challenges.docs[0];

    if (!challenge || Date.parse(challenge.expiresAt) <= Date.now()) {
      throw errors.UNAUTHORIZED();
    }

    const started = await initTransaction(req);

    try {
      if (!(await consumeChallengeAttempt(req, challenge.id))) {
        throw errors.RATE_LIMITED();
      }
      if (
        !challenge.codeHash ||
        !matchesDigest(
          `${input.challengeToken}:${input.code}`,
          challenge.codeHash,
        )
      ) {
        // Commit first so the failed attempt stays counted; the catch
        // below then has no open transaction to roll back.
        if (started) await commitTransaction(req);
        throw errors.UNAUTHORIZED();
      }

      const consumed = await postgresTransaction(req).execute<{ id: number }>(sql`
        UPDATE auth_challenges
        SET consumed_at = now(), updated_at = now()
        WHERE id = ${challenge.id}
          AND consumed_at IS NULL
          AND expires_at > now()
        RETURNING id
      `);

      if (consumed.rows.length !== 1) throw errors.UNAUTHORIZED();

      const customers = await req.payload.find({
        collection: "customers",
        depth: 0,
        limit: 1,
        overrideAccess: false,
        req,
        where: { phone: { equals: phone } },
      });
      const existing = customers.docs[0];

      if (existing && existing.status !== "active") {
        throw errors.UNAUTHORIZED();
      }
      const customer =
        existing
          ? existing.phoneVerifiedAt
            ? existing
            : await req.payload.update({
                collection: "customers",
                data: { phoneVerifiedAt: new Date().toISOString() },
                id: existing.id,
                overrideAccess: false,
                req,
                user: req.user,
              })
          : await req.payload.create({
              collection: "customers",
              data: {
                phone,
                phoneVerifiedAt: new Date().toISOString(),
                sessionVersion: 1,
                status: "active",
              },
              overrideAccess: false,
              req,
              user: req.user,
            });

      await req.payload.update({
        collection: "auth-challenges",
        data: {
          consumedAt: new Date().toISOString(),
          customer: customer.id,
        },
        id: challenge.id,
        overrideAccess: false,
        req,
        user: req.user,
      });

      // The session version is not readable through access control.
      const { sessionVersion } = await req.payload.findByID({
        collection: "customers",
        depth: 0,
        id: customer.id,
        overrideAccess: true,
        req,
        select: { sessionVersion: true },
      });

      if (started) await commitTransaction(req);

      return {
        displayName: customerDisplayName(customer),
        isNewCustomer: !existing,
        phone,
        profileComplete: isCustomerProfileComplete(customer),
        sessionVersion,
        userId: customer.id,
        verificationToken: signVerificationToken({
          expiresAt: Date.now() + 10 * 60_000,
          purpose: challenge.purpose === "login" ? "login" : "set-password",
          userId: customer.id,
        }),
      };
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },
};
