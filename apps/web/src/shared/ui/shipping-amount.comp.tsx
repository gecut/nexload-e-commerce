import { match } from "ts-pattern";

import { Money } from "./money.comp";

/** How a shipping method collects its fee; `null` is a method or order from before payment modes existed. */
export type ShippingPaymentMode = "pay-on-delivery" | "prepaid";

export type ShippingAmountProps = {
  amount: number;
  paymentMode: ShippingPaymentMode | null;
};

/** The shipping value of a payment summary, shared by the checkout and the order detail. */
export function ShippingAmount({ amount, paymentMode }: ShippingAmountProps) {
  return (
    match(paymentMode)
      .with("pay-on-delivery", () => "پرداخت هنگام تحویل")
      // A method or order from before payment modes existed has null: it was prepaid.
      .with("prepaid", null, () =>
        amount === 0 ? "رایگان" : <Money amount={amount} />,
      )
      .exhaustive()
  );
}
