import { CodeText } from "@/shared/ui/code-text";
import { Money } from "@/shared/ui/money";
import { ShippingAmount } from "@/shared/ui/shipping-amount";
import { TaxLine } from "@/shared/ui/tax-line";

import type { OrderDetail } from "./_order-types";

export type OrderBreakdownProps = {
  order: Pick<
    OrderDetail,
    | "discountAmount"
    | "discountSnapshot"
    | "finalAmount"
    | "shippingAmount"
    | "subtotal"
    | "taxAmount"
    | "taxIncludedInPrices"
  > & { shippingMethod: Pick<OrderDetail["shippingMethod"], "paymentMode"> };
};

/** The amounts the order recorded, in the order the checkout summed them. */
export function OrderBreakdown({ order }: OrderBreakdownProps) {
  return (
    <dl className="type-body grid gap-3">
      <div className="flex justify-between gap-3">
        <dt className="text-muted">جمع کالاها</dt>
        <dd className="font-semibold">
          <Money amount={order.subtotal} />
        </dd>
      </div>
      {order.discountAmount > 0 ? (
        <div className="text-success-soft-foreground flex justify-between gap-3">
          <dt>
            تخفیف
            {order.discountSnapshot ? (
              <span className="type-caption mt-1 block">
                <CodeText>{order.discountSnapshot.code}</CodeText>
              </span>
            ) : null}
          </dt>
          <dd className="font-semibold">
            − <Money amount={order.discountAmount} />
          </dd>
        </div>
      ) : null}
      <div className="flex justify-between gap-3">
        <dt className="text-muted">هزینه ارسال</dt>
        <dd className="font-semibold">
          <ShippingAmount
            amount={order.shippingAmount}
            paymentMode={order.shippingMethod.paymentMode}
          />
        </dd>
      </div>
      <TaxLine
        taxAmount={order.taxAmount}
        taxIncludedInPrices={order.taxIncludedInPrices}
      />
      <div className="border-border mt-2 flex justify-between gap-3 border-t pt-4">
        <dt className="font-semibold">مبلغ نهایی</dt>
        <dd className="font-semibold">
          <Money amount={order.finalAmount} />
        </dd>
      </div>
    </dl>
  );
}
