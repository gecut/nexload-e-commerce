import type { ContractRouterClient, InferContractRouterInputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { ORPCError } from "@orpc/client";

import { isPaymentRefused, type PaymentStartClient, startPayment } from "@/modules/orders/features";

type ApiClient = ContractRouterClient<ApiContract>;

/** The two calls of a pay press. */
export type PaymentClient = PaymentStartClient & { checkout: Pick<ApiClient["checkout"], "placeOrder"> };

/** What the customer confirmed, with `expectedTotal` as the amount on the pay button. */
export type ConfirmedOrder = Omit<InferContractRouterInputs<ApiContract>["checkout"]["placeOrder"], "idempotencyKey">;

/**
 * One checkout the customer pays for. Every retry sends the same order key, so an order whose answer was lost is found
 * again and never placed twice; a new address, shipping method or code starts a new intent.
 */
export type PaymentIntent = {
  orderKey: string
  paymentKey: string
  placedOrderId: null | number | string
};

/**
 * `payment-not-started`: the order is placed and waits for its payment, but the gateway gave no address.
 * `payment-refused`: the order is placed, and the shop takes no payment for it now, such as one that is paid already.
 */
export type PaymentStep =
  | { kind: "payment-not-started"; orderId: number | string }
  | { kind: "payment-refused"; orderId: number | string }
  | { kind: "price-changed" }
  | { kind: "redirect"; url: string };

export function newPaymentIntent(): PaymentIntent {
  return { orderKey: crypto.randomUUID(), paymentKey: crypto.randomUUID(), placedOrderId: null };
}

/**
 * Places the order once and asks for the gateway address. A changed total places nothing, so the intent stays as it is
 * for the next confirmation. A failed payment start keeps the placed order, so the next press asks for the gateway only.
 * An order that could not be placed rejects. `onPlaced` runs once, when the order exists: its goods left the cart.
 */
export async function placeAndPay(
  client: PaymentClient,
  intent: PaymentIntent,
  order: ConfirmedOrder,
  onPlaced?: () => void,
): Promise<PaymentStep> {
  if (intent.placedOrderId === null) {
    try {
      intent.placedOrderId = (await client.checkout.placeOrder({ ...order, idempotencyKey: intent.orderKey })).id;
    } catch (error) {
      if (error instanceof ORPCError && error.code === "PRICE_CHANGED") return { kind: "price-changed" };
      throw error;
    }
    onPlaced?.();
  }
  try {
    return { kind: "redirect", url: (await startPayment(client, intent, intent.placedOrderId)).redirectUrl };
  } catch (error) {
    // The API client logged the failure; the customer hears that the order exists and where to pay it.
    return { kind: isPaymentRefused(error) ? "payment-refused" : "payment-not-started", orderId: intent.placedOrderId };
  }
}
