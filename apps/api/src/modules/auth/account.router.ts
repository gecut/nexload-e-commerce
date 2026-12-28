import type { ApiAuthContext } from "@/shared/lib";

import {
  cms,
  consumeRateLimit,
  customerCmsOptions,
  protectedProcedures,
  requestClientIdentity
} from "@/shared/lib";

import { deliverLoginCode } from "./_login-code.service";
import { setCustomerSession } from "./login.service";

/*
 * The customer buckets have no client address in their key: a stolen session must not get new tries from a new address.
 */

/** One bucket for both changes, so that they do not give the current password or code twice the tries. */
function mayTryProof (context: ApiAuthContext): boolean {
  return consumeRateLimit(
    `account-proof-client:${requestClientIdentity(context)}`, 30, 15 * 60_000
  ) && consumeRateLimit(
    `account-proof:${context.session.userId}`, 10, 15 * 60_000
  );
}

function maySendCode (
  context: ApiAuthContext, purpose: "identity" | "phone"
): boolean {
  return consumeRateLimit(
    `account-code-client:${requestClientIdentity(context)}`, 20, 10 * 60_000
  ) && consumeRateLimit(
    `account-code:${purpose}:${context.session.userId}`, 5, 10 * 60_000
  );
}

function mayTryPhoneCode (context: ApiAuthContext): boolean {
  return consumeRateLimit(
    `phone-change-client:${requestClientIdentity(context)}`, 20, 15 * 60_000
  ) && consumeRateLimit(
    `phone-change:${context.session.userId}`, 10, 15 * 60_000
  );
}

/** The phone and the password of the signed-in customer. The CMS checks every proof and code. */
export const accountRouter = {
  changePassword: protectedProcedures.auth.changePassword.handler(async ({ context, errors, input, }) => {
    if (!mayTryProof(context)) throw errors.RATE_LIMITED();

    const { sessionVersion, } = await cms.operations.auth.changePassword(
      { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
    );

    // The change ends every session; the new version keeps this one.
    setCustomerSession(
      context, { ...context.session, sessionVersion, }
    );

    return { success: true, };
  }),
  confirmPhoneChange: protectedProcedures.auth.confirmPhoneChange.handler(async ({ context, errors, input, }) => {
    if (!mayTryPhoneCode(context)) throw errors.RATE_LIMITED();

    const { phone, sessionVersion, } = await cms.operations.auth.confirmPhoneChange(
      { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
    );

    // The change ends every session; the new version keeps this one.
    setCustomerSession(
      context, { ...context.session, phone, sessionVersion, }
    );

    return { phone, };
  }),
  requestIdentityCode: protectedProcedures.auth.requestIdentityCode.handler(async ({ context, errors, }) => {
    if (!maySendCode(
      context, "identity"
    )) throw errors.RATE_LIMITED();

    const result = await cms.operations.auth.requestIdentityCode(
      { customerId: context.session.userId, }, customerCmsOptions(context)
    );

    // `result.send` holds the code: it goes to the number the CMS names and never into the answer.
    if (await deliverLoginCode(
      result.phone, result
    ) === "failed") throw errors.SMS_DELIVERY_FAILED();

    return { expiresAt: result.expiresAt, };
  }),
  requestPhoneChange: protectedProcedures.auth.requestPhoneChange.handler(async ({ context, errors, input, }) => {
    // The step checks a proof and sends a code, so it counts as both.
    if (!mayTryProof(context) || !maySendCode(
      context, "phone"
    )) throw errors.RATE_LIMITED();

    const result = await cms.operations.auth.requestPhoneChange(
      { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
    );

    // `result.send` holds the code: it goes to the number the CMS names and never into the answer.
    if (await deliverLoginCode(
      result.phone, result
    ) === "failed") throw errors.SMS_DELIVERY_FAILED();

    return { expiresAt: result.expiresAt, };
  }),
};
