import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import { buildSmsTokens } from "@/modules/sms";
import { currentCmsLogger, postgresTransaction } from "@/shared/lib";
import { enqueueSms } from "@nexload-sdk/sms/payload";

import type { Customer } from "../../generated/payload-types";

import { lockCustomer } from "./customer-lock.service";
import { bumpSessionVersion } from "./session-version.service";

/**
 * Runs `change` in one transaction while the row of the customer is locked. Changes of one customer run one after the
 * other, so limits hold for parallel calls, and a session that ended while the call was waiting changes nothing.
 */
export async function withLockedCustomer<T>(
  req: PayloadRequest,
  errors: { UNAUTHORIZED(): Error },
  customer: Pick<Customer, "id" | "sessionVersion">,
  change: () => Promise<T>,
): Promise<T> {
  const started = await initTransaction(req);

  try {
    const locked = await lockCustomer(req, customer.id);

    if (locked?.sessionVersion !== customer.sessionVersion) throw errors.UNAUTHORIZED();
    const result = await change();

    if (started) await commitTransaction(req);

    return result;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

/** Uses up every open code of the account change: none of them outlives the change. */
async function closeAccountChallenges(req: PayloadRequest, customerId: number): Promise<void> {
  await postgresTransaction(req).execute(sql`
    UPDATE auth_challenges
    SET consumed_at = now(), updated_at = now()
    WHERE customer_id = ${customerId}
      AND consumed_at IS NULL
      AND purpose IN ('change-phone', 'confirm-identity')
  `);
}

/** Tells the owner of the account. It has no switch and no daily limit: a thief could reach the limit first. */
async function queueAccountNotice(req: PayloadRequest, change: string, phone: string): Promise<void> {
  const { queued } = await enqueueSms(req, {
    template: "account-changed",
    to: phone,
    tokens: buildSmsTokens({ change, key: "account-changed" }) as { token: string },
  });

  if (!queued) {
    currentCmsLogger("auth").warn(
      { event: "auth.account_notice.invalid_receptor", outcome: "failure" },
      "Account notice not queued: the phone of the customer is not a valid mobile number",
    );
  }
}

/**
 * Writes a new phone or password, ends every session, closes the open codes and queues the message to
 * `customer.phone`, the number before the change. Runs in the transaction of `withLockedCustomer`.
 */
export async function writeAccountChange(
  req: PayloadRequest,
  customer: Pick<Customer, "id" | "phone">,
  { change, data }: { change: "رمز" | "شماره"; data: Partial<Customer> },
): Promise<number> {
  await req.payload.update({
    collection: "customers",
    data,
    id: customer.id,
    // Nobody but these operations writes the phone and the password.
    overrideAccess: true,
    req,
    user: req.user,
  });
  await closeAccountChallenges(req, customer.id);
  await queueAccountNotice(req, change, customer.phone);

  return bumpSessionVersion(req, customer.id);
}
