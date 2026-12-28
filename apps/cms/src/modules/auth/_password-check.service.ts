import type { PayloadRequest } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";

import { passwordAttemptState, verifyCustomerPassword } from "./customer-credentials.service";
import { lockCustomer, type LockedCustomer } from "./customer-lock.service";

export type PasswordCheck = "correct" | "locked" | "wrong";

async function compare(customer: LockedCustomer | null, password: string, now: Date): Promise<PasswordCheck> {
  if (!customer?.passwordHash) return "wrong";
  if (customer.passwordLockUntil && customer.passwordLockUntil > now) return "locked";

  return await verifyCustomerPassword(password, customer.passwordHash) ? "correct" : "wrong";
}

/**
 * Compares the password of a customer and counts a wrong one. The row stays locked meanwhile, so parallel guesses are
 * counted one by one. The count is committed before the caller answers with an error: call it outside a transaction.
 */
export async function checkCustomerPassword(
  req: PayloadRequest,
  customerId: number,
  password: string,
): Promise<PasswordCheck> {
  const now = new Date();
  const started = await initTransaction(req);

  try {
    const customer = await lockCustomer(req, customerId);
    const result = await compare(customer, password, now);

    // A locked password is not tried, and without a password there is nothing to count.
    if (customer?.passwordHash && result !== "locked") {
      await req.payload.update({
        collection: "customers",
        data: passwordAttemptState(customer.passwordFailedAttempts, now, result === "correct"),
        id: customerId,
        overrideAccess: true,
        req,
      });
    }
    if (started) await commitTransaction(req);

    return result;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}
