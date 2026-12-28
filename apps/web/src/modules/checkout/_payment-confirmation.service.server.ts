import "server-only";
import { match } from "ts-pattern";

import { loadCustomOrder } from "@/modules/custom-orders/server";
import { loadOrder } from "@/modules/orders/server";
import { parseOrderId } from "@/shared/lib";
import { getSession, logWebWarn } from "@/shared/lib/server";

import type { PaymentResultQuery, PaymentResultTarget } from "./payment-result.util";

/** What the shop itself says about the order of a payment. */
export type StoredPayment = { customOrderNumber: null | string; paid: boolean };

export type LoadStoredPayment = (target: PaymentResultTarget) => Promise<null | StoredPayment>;

export type ConfirmedPaymentResult = { customOrderNumber: null | string; result: PaymentResultQuery };

/** The payment of an order of the signed-in customer; `null` when signed out, or when the customer has no such order. */
export async function loadStoredPayment(target: PaymentResultTarget): Promise<null | StoredPayment> {
  const id = parseOrderId((target.target === "order" ? target.orderId : target.customOrderId) ?? "");

  if (id === null || (await getSession()) === null) return null;

  return match(target)
    .with({ target: "order" }, async () => {
      const order = await loadOrder(id);

      return order && { customOrderNumber: null, paid: order.paidAt !== null };
    })
    .with({ target: "custom-order" }, async ({ purpose }) => {
      const order = await loadCustomOrder(id);

      if (order === null) return null;
      const paid = match(purpose)
        // Without a purpose the page only says that the order is placed, and the deposit is what places it.
        .with("deposit", null, () => order.depositPaid > 0)
        .with("balance", () => order.balancePaid > 0)
        .exhaustive();

      return { customOrderNumber: order.number, paid };
    })
    .exhaustive();
}

/**
 * Anybody can write `outcome=succeeded` in the address, so a success is shown only when the shop has the money booked.
 * An order that is not paid, or that cannot be read now, is `pending`: that copy asks the customer not to pay again.
 */
export async function confirmPaymentResult(
  result: PaymentResultQuery,
  load: LoadStoredPayment,
): Promise<ConfirmedPaymentResult> {
  if (result.outcome !== "succeeded") return { customOrderNumber: null, result };
  const startedAt = performance.now();

  try {
    const stored = await load(result.target);

    if (stored === null) return { customOrderNumber: null, result: { ...result, outcome: "error" } };

    return {
      customOrderNumber: stored.customOrderNumber,
      result: stored.paid ? result : { ...result, outcome: "pending" },
    };
  } catch (error) {
    logWebWarn(
      {
        component: "checkout",
        durationMs: Math.round(performance.now() - startedAt),
        event: "payment.result_confirmation.failed",
        target: result.target.target,
      },
      error,
      "Payment result not confirmed; rendering it as pending",
    );

    return { customOrderNumber: null, result: { ...result, outcome: "pending" } };
  }
}
