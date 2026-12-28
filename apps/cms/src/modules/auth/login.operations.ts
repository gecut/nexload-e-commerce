import { type cmsOperations } from "@repo/contracts/cms";
import { normalizeIranianMobile } from "@repo/schema/semantic-fields";
import {
  commitTransaction,
  initTransaction,
  killTransaction,
} from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { issueChallenge } from "./_challenge-issue.service";
import { challengePurpose, readVerificationToken } from "./_challenge.service";
import { checkCustomerPassword } from "./_password-check.service";
import { verifyOtpHandler } from "./_verify-otp.operations";
import { accountHandlers } from "./account.operations";
import { requireCustomer } from "./customer-assertion.service";
import { hashCustomerPassword } from "./customer-credentials.service";
import { lockCustomer } from "./customer-lock.service";
import { customerDisplayName, isCustomerProfileComplete } from "./customer-profile.util";
import { bumpSessionVersion } from "./session-version.service";

type AuthHandlers = CMSOperationHandlers<typeof cmsOperations>["auth"];

export const authHandlers: AuthHandlers = {
  ...accountHandlers,

  async authenticatePassword({ errors, input, req }) {
    let phone: string;

    try {
      phone = normalizeIranianMobile(input.phone);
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

    // One answer for every reason, so nobody learns which numbers have an account.
    if (
      !customer
      || customer.status !== "active"
      || await checkCustomerPassword(req, customer.id, input.password) !== "correct"
    ) {
      throw errors.UNAUTHORIZED();
    }

    return {
      displayName: customerDisplayName(customer),
      phone: customer.phone,
      profileComplete: isCustomerProfileComplete(customer),
      sessionVersion: customer.sessionVersion,
      userId: customer.id,
    };
  },

  async cancelChallenge({ input, req }) {
    // System cleanup of a challenge whose code `apps/api` could not send; the collection denies delete to every principal.
    const deleted = await req.payload.delete({
      collection: "auth-challenges",
      overrideAccess: true,
      req,
      where: { token: { equals: input.challengeToken, }, },
    });

    return { cancelled: deleted.docs.length > 0, };
  },

  async requestOtp({ errors, input, req }) {
    let phone: string;

    try {
      phone = normalizeIranianMobile(input.phone);
    } catch (error) {
      throw errors.BAD_REQUEST({ cause: error });
    }

    const challenge = await issueChallenge(req, { phone, purpose: challengePurpose(input.purpose), });

    if (!challenge) throw errors.RATE_LIMITED();

    return challenge;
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
      const customer = await lockCustomer(req, verification.userId);

      // The token is from before another change, or it was used already.
      if (customer?.sessionVersion !== verification.sessionVersion) throw errors.UNAUTHORIZED();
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

  verifyOtp: verifyOtpHandler,
};
