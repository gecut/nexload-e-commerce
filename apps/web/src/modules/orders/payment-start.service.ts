import type { ContractRouterClient } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { ORPCError } from "@orpc/client";

type ApiClient = ContractRouterClient<ApiContract>;

export type PaymentStartClient = { payments: Pick<ApiClient["payments"], "createAttempt"> };

/** The shop takes no payment for the order now: it is paid already, it is closed, or a payment of it is being checked. */
export const isPaymentRefused = (error: unknown): boolean => error instanceof ORPCError && error.code === "CONFLICT";

/**
 * Asks for the gateway address of a placed order. The same key finds a payment that is still open. The shop refuses the
 * key of a payment that has ended, such as one that the gateway refused, so a new key starts another payment then; it
 * is kept in `kept`. An order that takes no payment is refused for every key.
 */
export async function startPayment(client: PaymentStartClient, kept: { paymentKey: string }, orderId: number | string) {
  try {
    return await client.payments.createAttempt({ idempotencyKey: kept.paymentKey, orderId });
  } catch (error) {
    if (!isPaymentRefused(error)) throw error;
    kept.paymentKey = crypto.randomUUID();

    return client.payments.createAttempt({ idempotencyKey: kept.paymentKey, orderId });
  }
}
