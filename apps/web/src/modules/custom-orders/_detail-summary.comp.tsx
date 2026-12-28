import type { CustomOrderDetail } from "@repo/contracts/custom-orders";
import type { ReactNode } from "react";

import { match } from "ts-pattern";

import { Money, ShippingAmount } from "@/shared/ui";

import { CustomOrderPayTrigger } from "./_pay-trigger.comp.client";
import { SignedMoney } from "./_signed-money.comp";
import { customerCustomOrderAction } from "./status.util";

export type CustomOrderDetailSummaryProps = {
  order: Pick<
    CustomOrderDetail,
    | "adjustmentTotal"
    | "balanceAmount"
    | "balancePaid"
    | "depositAmount"
    | "depositPaid"
    | "id"
    | "orderTotal"
    | "shippingAmount"
    | "shippingMethod"
    | "status"
  >;
};

/** A long amount goes under its label instead of over the edge of the panel, and stays at the end side. */
function Row({ children, className, label }: { children: ReactNode; className?: string; label: ReactNode }) {
  return (
    <div className={`flex flex-wrap justify-between gap-x-3 ${className ?? ""}`}>
      <dt>{label}</dt>
      <dd className="ms-auto shrink-0 font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

/**
 * Payment summary panel for a custom order (same pattern as the estimator), handing off only the
 * interactive pay trigger to a client leaf when a deposit or balance payment is due.
 */
export function CustomOrderDetailSummary({ order }: CustomOrderDetailSummaryProps) {
  const remainingBalance = Math.max(0, order.balanceAmount - order.balancePaid);
  const action = customerCustomOrderAction(order.status);
  const actionMeta = action === null
    ? null
    : match(action)
        .with("pay-deposit", () => ({
          amount: order.depositAmount,
          amountLabel: "بیعانه",
          buttonLabel: "پرداخت بیعانه",
          purpose: "deposit" as const,
        }))
        .with("pay-balance", () =>
          remainingBalance > 0
            ? {
                amount: remainingBalance,
                amountLabel: "باقی‌مانده",
                buttonLabel: "پرداخت باقی‌مانده",
                purpose: "balance" as const,
              }
            : null,
        )
        .exhaustive();

  const summary = (
    <>
      <h2 className="type-section-title">خلاصه پرداخت</h2>
      <dl className="type-body mt-5 grid gap-3">
        <Row label={<span className="text-muted">جمع سفارش</span>}>
          <Money amount={order.orderTotal} />
        </Row>
        {order.adjustmentTotal !== 0 ? (
          <Row label={<span className="text-muted">اصلاح‌ها</span>}>
            <SignedMoney amount={order.adjustmentTotal} />
          </Row>
        ) : null}
        <Row label={<span className="text-muted">هزینهٔ ارسال</span>}>
          <ShippingAmount
            amount={order.shippingAmount}
            paymentMode={order.shippingMethod.paymentMode}
          />
        </Row>
        <Row label={<span className="text-muted">بیعانهٔ پرداخت‌شده</span>}>
          <Money amount={order.depositPaid} />
        </Row>
        {order.balancePaid > 0 ? (
          <Row label={<span className="text-muted">تسویهٔ پرداخت‌شده</span>}>
            <Money amount={order.balancePaid} />
          </Row>
        ) : null}
        <Row className="type-section-title mt-2 pt-2" label="باقی‌مانده">
          <Money amount={remainingBalance} />
        </Row>
      </dl>
    </>
  );

  if (!actionMeta) {
    return (
      <section className="bg-surface-secondary/60 rounded-surface p-6">
        {summary}
      </section>
    );
  }

  return (
    <CustomOrderPayTrigger
      amount={actionMeta.amount}
      amountLabel={actionMeta.amountLabel}
      buttonLabel={actionMeta.buttonLabel}
      orderId={order.id}
      purpose={actionMeta.purpose}
    >
      {summary}
    </CustomOrderPayTrigger>
  );
}
