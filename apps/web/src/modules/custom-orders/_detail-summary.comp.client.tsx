"use client";

import type { CustomOrderDetail } from "@repo/contracts/custom-orders";
import type { ReactNode } from "react";

import { Button } from "@heroui/react";
import { match } from "ts-pattern";

import { Money, ShippingAmount, StatusMessage } from "@/shared/ui";

import { customerCustomOrderAction } from "./status.util";

export type CustomOrderDetailSummaryProps = {
  errorMessage: string | null;
  onPay: (purpose: "balance" | "deposit") => void;
  order: Pick<
    CustomOrderDetail,
    | "adjustmentTotal"
    | "balanceAmount"
    | "depositAmount"
    | "depositPaid"
    | "orderTotal"
    | "shippingAmount"
    | "shippingMethod"
    | "status"
  >;
  pending: boolean;
};

function Row({ children, className, label }: { children: ReactNode; className?: string; label: ReactNode }) {
  return (
    <div className={`flex justify-between gap-3 ${className ?? ""}`}>
      <dt>{label}</dt>
      <dd className="shrink-0 font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

function SignedMoney({ amount }: { amount: number }) {
  if (amount > 0) {
    return (
      <>
        + <Money amount={amount} />
      </>
    );
  }

  return (
    <>
      − <Money amount={Math.abs(amount)} />
    </>
  );
}

/**
 * Payment summary panel for a custom order (same pattern as the estimator), plus the mobile
 * sticky action bar when a deposit or balance payment is due.
 */
export function CustomOrderDetailSummary({
  errorMessage,
  onPay,
  order,
  pending,
}: CustomOrderDetailSummaryProps) {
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
        .with("pay-balance", () => ({
          amount: order.balanceAmount,
          amountLabel: "باقی‌مانده",
          buttonLabel: "پرداخت باقی‌مانده",
          purpose: "balance" as const,
        }))
        .exhaustive();

  const payButton = actionMeta ? (
    <Button
      className="min-h-control-lg w-full font-semibold"
      isDisabled={pending}
      isPending={pending}
      onPress={() => onPay(actionMeta.purpose)}
      size="lg"
      variant="primary"
    >
      {actionMeta.buttonLabel}
    </Button>
  ) : null;

  return (
    <>
      <section className="bg-surface-secondary/60 rounded-surface p-6">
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
          <Row className="type-section-title mt-2 pt-2" label="باقی‌مانده">
            <Money amount={order.balanceAmount} />
          </Row>
        </dl>
        {payButton ? <div className="mt-5">{payButton}</div> : null}
        {errorMessage ? (
          <StatusMessage className="mt-4" tone="danger">
            {errorMessage}
          </StatusMessage>
        ) : null}
      </section>
      {actionMeta ? (
        /* flat-exception: floating layer. The bar floats over the page, so it takes shadow-overlay and no edge line. */
        <div
          className="z-sticky-bar bg-surface shadow-overlay purchase-bar-safe-padding fixed inset-x-0 bottom-0 flex items-center justify-between gap-3 px-4 pt-3 sm:px-6 lg:hidden"
          data-mobile-purchase-bar=""
        >
          <div className="grid min-w-0 gap-0.5">
            <span className="type-caption text-muted">{actionMeta.amountLabel}</span>
            <span className="type-body text-accent font-extrabold tabular-nums">
              <Money amount={actionMeta.amount} />
            </span>
          </div>
          <div className="shrink-0">
            <Button
              className="min-h-control-lg font-semibold"
              isDisabled={pending}
              isPending={pending}
              onPress={() => onPay(actionMeta.purpose)}
              size="lg"
              variant="primary"
            >
              {actionMeta.buttonLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
