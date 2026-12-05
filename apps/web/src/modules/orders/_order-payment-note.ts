import { match, P } from "ts-pattern";

import type { OrderStatus } from "./order-status";

export type OrderPaymentNote = {
  /** The order was paid; the note carries the check icon. */
  paid: boolean;
  text: string;
};

/**
 * The payment summary note of an order the customer cannot pay now, chosen by its status.
 * An unpaid order without the `pay` action has a payment being verified, or it expired.
 */
export function orderPaymentNote(status: OrderStatus): OrderPaymentNote {
  return match(status)
    .with(P.union("paid", "processing", "shipped", "delivered"), () => ({
      paid: true,
      text: "این سفارش نیاز به پرداخت ندارد.",
    }))
    .with("cancelled", () => ({
      paid: false,
      text: "این سفارش لغو شده است.",
    }))
    .with(P.union("pending-payment", "expired"), () => ({
      paid: false,
      text: "پرداخت این سفارش در حال حاضر ممکن نیست.",
    }))
    .exhaustive();
}
