import {
  clearCookie,
  cms,
  consumeRateLimit,
  customerCmsOptions,
  LEGACY_SESSION_COOKIE,
  logApiError,
  phoneRateKey,
  protectedProcedures,
  publicProcedures,
  requestClientIdentity,
  SESSION_COOKIE
} from "@/shared/lib";
import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

import { deliverLoginCode } from "./_login-code.service";
import { accountRouter } from "./account.router";
import { logInCustomer } from "./login.service";

export const authRouter = {
  ...accountRouter,
  loginWithPassword: publicProcedures.auth.loginWithPassword.handler(async ({ context, errors, input, }) => {
    const identity = requestClientIdentity(context);

    if (!consumeRateLimit(
      `password-login-client:${identity}`, 30, 15 * 60_000
    ) || !consumeRateLimit(
      `password-login:${identity}:${phoneRateKey(input.phone)}`, 10, 15 * 60_000
    )) {
      throw errors.RATE_LIMITED();
    }
    const result = await cms.operations.auth.authenticatePassword(input);
    const cart = await logInCustomer(
      context, result
    );

    return {
      requiresProfileCompletion: !result.profileComplete,
      userId: result.userId,
      ...cart,
    };
  }),
  me: protectedProcedures.auth.me.handler(async ({ context, }) => {
    const profile = await cms.operations.customers.getSessionProfile(
      { customerId: context.session.userId, }, customerCmsOptions(context)
    );

    return {
      displayName: profile.displayName,
      hasPassword: profile.hasPassword,
      id: profile.userId,
      phone: profile.phone,
      requiresProfileCompletion: !profile.profileComplete,
    };
  }),
  requestOtp: publicProcedures.auth.requestOtp.handler(async ({ context, errors, input, }) => {
    const identity = requestClientIdentity(context);

    if (!consumeRateLimit(
      `otp-client:${identity}`, 20, 10 * 60_000
    ) || !consumeRateLimit(
      `otp:${identity}:${phoneRateKey(input.phone)}`, 5, 10 * 60_000
    )) {
      throw errors.RATE_LIMITED();
    }
    const result = await cms.operations.auth.requestOtp({
      phone: input.phone,
      purpose: "login",
    });

    // `result.send` holds the login code: it goes to the SMS server and never into the answer.
    if (await deliverLoginCode(
      input.phone, result
    ) === "failed") throw errors.SMS_DELIVERY_FAILED();

    return {
      challengeToken: result.challengeToken,
      expiresAt: result.expiresAt,
    };
  }),
  requestPasswordReset: publicProcedures.auth.requestPasswordReset.handler(async ({ context, errors, input, }) => {
    const identity = requestClientIdentity(context);

    if (!consumeRateLimit(
      `password-reset-client:${identity}`, 10, 10 * 60_000
    ) || !consumeRateLimit(
      `password-reset:${identity}:${phoneRateKey(input.phone)}`, 5, 10 * 60_000
    )) {
      throw errors.RATE_LIMITED();
    }
    const result = await cms.operations.auth.requestOtp({
      phone: input.phone,
      purpose: "set-password",
    });

    // `result.send` holds the login code: it goes to the SMS server and never into the answer.
    if (await deliverLoginCode(
      input.phone, result
    ) === "failed") throw errors.SMS_DELIVERY_FAILED();

    return {
      challengeToken: result.challengeToken,
      expiresAt: result.expiresAt,
    };
  }),
  resetPassword: publicProcedures.auth.resetPassword.handler(async ({ context, errors, input, }) => {
    const identity = requestClientIdentity(context);

    if (!consumeRateLimit(
      `password-reset-verify-client:${identity}`, 20, 15 * 60_000
    ) || !consumeRateLimit(
      `password-reset-verify:${identity}:${phoneRateKey(input.phone)}`, 10, 15 * 60_000
    )) {
      throw errors.RATE_LIMITED();
    }
    const verified = await cms.operations.auth.verifyOtp({
      challengeToken: input.challengeToken,
      code: input.code,
      phone: input.phone,
    });
    const result = await cms.operations.auth.setPassword({
      password: input.password,
      verificationToken: verified.verificationToken,
    });
    // The new password bumps the session version, so the session takes it from the result.
    const cart = await logInCustomer(
      context, { ...verified, ...result, }
    );

    return {
      requiresProfileCompletion: !verified.profileComplete,
      userId: result.userId,
      ...cart,
    };
  }),
  signOut: protectedProcedures.auth.signOut.handler(async ({ context, }) => {
    const startedAt = Date.now();

    try {
      await cms.operations.auth.revokeSessions(
        { customerId: context.session.userId, }, customerCmsOptions(context)
      );
    } catch (error) {
      // A CMS 401 means the session is already revoked: an expected outcome, not an error.
      if (!isDefinedError(
        error, "UNAUTHORIZED"
      )) {
        logApiError(
          {
            component: "rpc",
            durationMs: Math.max(
              0, Date.now() - startedAt
            ),
            event: "auth.sign_out.revoke",
            operation: "auth.signOut",
          }, error, "Failed to revoke sessions on sign-out"
        );
      }
    }
    clearCookie(
      context, SESSION_COOKIE, LEGACY_SESSION_COOKIE
    );

    return { success: true, };
  }),
  verifyOtp: publicProcedures.auth.verifyOtp.handler(async ({ context, errors, input, }) => {
    const identity = requestClientIdentity(context);

    if (!consumeRateLimit(
      `otp-verify:${identity}`, 20, 10 * 60_000
    )) {
      throw errors.RATE_LIMITED();
    }
    const result = await cms.operations.auth.verifyOtp(input);
    const cart = await logInCustomer(
      context, result
    );

    return {
      isNewCustomer: result.isNewCustomer,
      requiresProfileCompletion: !result.profileComplete,
      userId: result.userId,
      ...cart,
    };
  }),
};
