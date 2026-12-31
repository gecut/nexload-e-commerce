import { type cmsOperations } from "@repo/contracts/cms";
import { normalizeIranianMobile } from "@repo/schema/semantic-fields";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { withTransaction } from "@nexload-sdk/payload-hooks";

import {
  consumeChallenge,
  consumeChallengeAttempt,
  matchesChallengeDigest,
  signInPurpose,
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
  const purpose = signInPurpose(challenge?.purpose);

  // Refused before the attempt is counted: a code of the account change stays good for its own step.
  if (!challenge || !purpose || Date.parse(challenge.expiresAt) <= Date.now()) {
    throw errors.UNAUTHORIZED();
  }

  const session = await withTransaction(req, async () => {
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
      // No throw here: it would roll back the count of the failed attempt.
      return null;
    }

    if (!(await consumeChallenge(req, challenge.id))) throw errors.UNAUTHORIZED();

    // Phone, status and session version come from one read, which needs `overrideAccess`: a phone change that commits
    // after it leaves the old version in the answer, and `requireCustomer` refuses that session.
    const customers = await req.payload.find({
      collection: "customers",
      depth: 0,
      limit: 1,
      overrideAccess: true,
      req,
      where: { phone: { equals: phone } },
    });
    const existing = customers.docs[0];

    if (existing && existing.status !== "active") {
      throw errors.UNAUTHORIZED();
    }
    const sessionVersion = existing?.sessionVersion ?? 1;
    const customer =
      existing
        ? existing.phoneVerifiedAt
          ? existing
          : await req.payload.update({
              collection: "customers",
              data: { phoneVerifiedAt: new Date().toISOString() },
              id: existing.id,
              overrideAccess: true,
              req,
              user: req.user,
            })
        : await req.payload.create({
            collection: "customers",
            data: {
              phone,
              phoneVerifiedAt: new Date().toISOString(),
              sessionVersion,
              status: "active",
            },
            overrideAccess: true,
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
      overrideAccess: true,
      req,
      user: req.user,
    });

    return {
      displayName: customerDisplayName(customer),
      isNewCustomer: !existing,
      phone,
      profileComplete: isCustomerProfileComplete(customer),
      sessionVersion,
      userId: customer.id,
      verificationToken: signVerificationToken({
        expiresAt: Date.now() + 10 * 60_000,
        purpose,
        sessionVersion,
        userId: customer.id,
      }),
    };
  });

  if (!session) throw errors.UNAUTHORIZED();

  return session;
};
