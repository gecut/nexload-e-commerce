import "server-only";
import { unstable_rethrow } from "next/navigation";

import { loadOrder } from "@/modules/orders/server";
import { parseOrderId } from "@/shared/lib";
import { getSession, logWebWarn } from "@/shared/lib/server";

import type { PaymentResultQuery } from "./payment-result.util";

/** What the shop itself says about the order of a payment. */
export type StoredPayment = { paid: boolean };

export type LoadStoredPayment = (orderId: null | string) => Promise<null | StoredPayment>;

/** The payment of an order of the signed-in customer; `null` when signed out, or when the customer has no such order. */
export async function loadStoredPayment(orderId: null | string): Promise<null | StoredPayment> {
  const id = parseOrderId(orderId ?? "");

  if (id === null || (await getSession()) === null) return null;
  const order = await loadOrder(id);

  return order && { paid: order.paidAt !== null };
}

/**
 * Anybody can write `outcome=succeeded` in the address, so a success is shown only when the shop has the money booked.
 * An order that is not paid, or that cannot be read now, is `pending`: that copy asks the customer not to pay again.
 */
export async function confirmPaymentResult(
  result: PaymentResultQuery,
  load: LoadStoredPayment,
): Promise<PaymentResultQuery> {
  if (result.outcome !== "succeeded") return result;
  const startedAt = performance.now();

  try {
    const stored = await load(result.orderId);

    if (stored === null) return { ...result, outcome: "error" };

    return stored.paid ? result : { ...result, outcome: "pending" };
  } catch (error) {
    unstable_rethrow(error);
    logWebWarn(
      {
        component: "checkout",
        durationMs: Math.round(performance.now() - startedAt),
        event: "payment.result_confirmation.failed",
      },
      error,
      "Payment result not confirmed; rendering it as pending",
    );

    return { ...result, outcome: "pending" };
  }
}
