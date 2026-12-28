import type { cmsOperations } from "@repo/contracts/cms";
import type { PayloadRequest } from "payload";

import { normalizeIranianMobile } from "@repo/schema/semantic-fields";
import { match } from "ts-pattern";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { isUniqueViolation } from "@/shared/lib";

import type { IssuedChallenge } from "./_challenge-issue.service";
import type { ProofCheck } from "./_identity-proof.service";

import { withLockedCustomer, writeAccountChange } from "./_account-change.service";
import { issueChallenge } from "./_challenge-issue.service";
import { consumeChallenge } from "./_challenge.service";
import { checkCustomerCode, checkIdentityProof } from "./_identity-proof.service";
import { requireCustomer } from "./customer-assertion.service";
import { hashCustomerPassword } from "./customer-credentials.service";

type AuthHandlers = CMSOperationHandlers<typeof cmsOperations>["auth"];
type AccountHandlers = Pick<AuthHandlers, "changePassword" | "confirmPhoneChange" | "requestIdentityCode" | "requestPhoneChange">;

/** The refusals of a check. `wrong` is the error of the step, never `UNAUTHORIZED`, which would sign the customer out. */
type CheckErrors = { tooMany(): Error; wrong(): Error };

function acceptCheck<Check extends ProofCheck>(check: Check, errors: CheckErrors): Extract<Check, { status: "correct" }> {
  return match<ProofCheck>(check)
    .with({ status: "correct" }, (correct) => correct)
    .with({ status: "too-many" }, () => { throw errors.tooMany(); })
    .with({ status: "wrong" }, () => { throw errors.wrong(); })
    .exhaustive() as Extract<Check, { status: "correct" }>;
}

/** Uses the code of a check up. Of two calls with one code, the second one finds it used. */
async function useCode(req: PayloadRequest, challengeId: number | null, errors: CheckErrors): Promise<void> {
  if (challengeId !== null && !await consumeChallenge(req, challengeId)) throw errors.wrong();
}

function sentTo(phone: string, challenge: IssuedChallenge | null, errors: { RATE_LIMITED(): Error }) {
  if (!challenge) throw errors.RATE_LIMITED();

  return { ...challenge, phone };
}

function newPhone(value: string, errors: { BAD_REQUEST(options: { cause: unknown }): Error }): string {
  try {
    return normalizeIranianMobile(value);
  } catch (error) {
    throw errors.BAD_REQUEST({ cause: error });
  }
}

async function isPhoneTaken(req: PayloadRequest, phone: string): Promise<boolean> {
  const { totalDocs } = await req.payload.count({
    collection: "customers",
    overrideAccess: true,
    req,
    where: { phone: { equals: phone } },
  });

  return totalDocs > 0;
}

/**
 * What a signed-in customer changes about their own sign-in: the phone and the password. An open session alone changes
 * nothing. Each check counts its attempt in a transaction of its own; the change and the used code commit together.
 */
export const accountHandlers: AccountHandlers = {
  async changePassword({ errors, input, req }) {
    const customer = await requireCustomer(req, errors, input.customerId);
    const refusals = { tooMany: errors.RATE_LIMITED, wrong: errors.WRONG_PROOF };
    const { challengeId } = acceptCheck(await checkIdentityProof(req, customer, input.proof), refusals);
    const passwordHash = await hashCustomerPassword(input.newPassword);

    return withLockedCustomer(req, errors, customer, async () => {
      await useCode(req, challengeId, refusals);

      return {
        sessionVersion: await writeAccountChange(req, customer, {
          change: "رمز",
          data: {
            passwordChangedAt: new Date().toISOString(),
            passwordFailedAttempts: 0,
            passwordHash,
            passwordLockUntil: null,
          },
        }),
      };
    });
  },

  async confirmPhoneChange({ errors, input, req }) {
    const customer = await requireCustomer(req, errors, input.customerId);
    const phone = newPhone(input.phone, errors);
    const refusals = { tooMany: errors.RATE_LIMITED, wrong: errors.WRONG_CODE };
    const { challengeId } = acceptCheck(
      await checkCustomerCode(req, { code: input.code, customerId: customer.id, phone, purpose: "change-phone" }),
      refusals,
    );

    return withLockedCustomer(req, errors, customer, async () => {
      if (await isPhoneTaken(req, phone)) throw errors.PHONE_IN_USE();
      await useCode(req, challengeId, refusals);

      try {
        const sessionVersion = await writeAccountChange(req, customer, {
          change: "شماره",
          data: { phone, phoneVerifiedAt: new Date().toISOString() },
        });

        return { phone, sessionVersion };
      } catch (error) {
        // Somebody took the number after the count above. The database refused it, so the transaction is rolled back.
        if (isUniqueViolation(error, { collection: "customers", path: "phone" })) throw errors.PHONE_IN_USE({ cause: error });
        throw error;
      }
    });
  },

  async requestIdentityCode({ errors, input, req }) {
    const customer = await requireCustomer(req, errors, input.customerId);

    return withLockedCustomer(req, errors, customer, async () => sentTo(
      customer.phone,
      await issueChallenge(req, { customerId: customer.id, phone: customer.phone, purpose: "confirm-identity" }),
      errors,
    ));
  },

  async requestPhoneChange({ errors, input, req }) {
    const customer = await requireCustomer(req, errors, input.customerId);
    const phone = newPhone(input.phone, errors);

    if (phone === customer.phone) throw errors.BAD_REQUEST();
    const refusals = { tooMany: errors.RATE_LIMITED, wrong: errors.WRONG_PROOF };
    // The proof comes first: without it, an open session could find out which numbers have an account.
    const { challengeId } = acceptCheck(await checkIdentityProof(req, customer, input.proof), refusals);

    return withLockedCustomer(req, errors, customer, async () => {
      if (await isPhoneTaken(req, phone)) throw errors.PHONE_IN_USE();
      await useCode(req, challengeId, refusals);

      return sentTo(phone, await issueChallenge(req, { customerId: customer.id, phone, purpose: "change-phone" }), errors);
    });
  },
};
