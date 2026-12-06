import { sql } from "@payloadcms/db-postgres";
import { type cmsOperations } from "@repo/contracts/cms";
import { normalizeIranianMobile } from "@repo/schema/semantic-fields";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { postgresTransaction } from "@/shared/lib";

import {
  consumeChallengeAttempt,
  matchesChallengeDigest,
  signVerificationToken,
} from "./_challenge.service";
import { customerDisplayName, isCustomerProfileComplete } from "./customer-profile.util";

type AuthHandlers = CMSOperationHandlers<typeof cmsOperations>["auth"];

export const verifyOtpHandler: AuthHandlers["verifyOtp"] = async ({ errors, input, req }) => {
  let phone: string;

  try {
    phone = normalizeIranianMobile(input.phone);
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
      !matchesChallengeDigest(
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
};
