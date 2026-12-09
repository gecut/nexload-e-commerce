import { randomInt, randomUUID } from "node:crypto";

import { type cmsOperations } from "@repo/contracts/cms";
import { normalizeIranianMobile } from "@repo/schema/semantic-fields";
import {
  commitTransaction,
  initTransaction,
  killTransaction,
} from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import {
  buildSmsTokens,
  isUnderSmsDailyLimit,
  readSmsSettings,
  sendPreparedSms,
} from "@/modules/sms";
import { cmsEnv, writeCmsEvent } from "@/shared/lib";

import {
  challengeCodeHash,
  challengePurpose,
  readVerificationToken,
} from "./_challenge.service";
import { verifyOtpHandler } from "./_verify-otp.operations";
import { requireCustomer } from "./customer-assertion.service";
import {
  hashCustomerPassword,
  passwordAttemptState,
  verifyCustomerPassword,
} from "./customer-credentials.service";
import { customerDisplayName, isCustomerProfileComplete } from "./customer-profile.util";
import { assertOutsideTransaction, loginCode } from "./request-otp.util";
import { sendLoginCode } from "./send-login-code.service";
import { bumpSessionVersion } from "./session-version.service";

type AuthHandlers = CMSOperationHandlers<typeof cmsOperations>["auth"];

export const authHandlers: AuthHandlers = {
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
      phone = normalizeIranianMobile(input.phone);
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
    const code = loginCode(cmsEnv.testOtpEnabled, () => randomInt(0, 1_000_000));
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

    if (cmsEnv.testOtpEnabled) {
      // Test OTP mode: the code is the fixed test code, so no SMS goes out.
      writeCmsEvent(
        "warn",
        { challengeId: challenge.id, event: "auth.login_code.test_mode_used", },
        "Login code not sent: test OTP mode is on",
      );

      return { challengeToken, delivery: "skipped" as const, expiresAt };
    }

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

  verifyOtp: verifyOtpHandler,
};
