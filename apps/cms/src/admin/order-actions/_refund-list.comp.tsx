"use client";

import type { staffOrderViewSchema } from "@repo/contracts/cms";
import type { z } from "zod";

import { formatCardNumber, formatSheba } from "@nexload-sdk/persian/bank";
import { formatMoney, money } from "@nexload-sdk/persian/money";

import { PendingRefundForms, type RunOrderOperation } from "./_pending-refund-forms.comp";

type StaffRefund = z.output<typeof staffOrderViewSchema>["refunds"][number];

const refundStatusLabels = {
  paid: "پرداخت‌شده",
  pending: "در انتظار",
  rejected: "ردشده",
} as const satisfies Record<StaffRefund["status"], string>;

const refundCauseLabels = {
  "order-cancelled": "لغو سفارش",
  "other": "سایر",
  "return": "مرجوعی",
  "verification-incident": "رخداد پرداخت",
} as const satisfies Record<StaffRefund["cause"], string>;

type RefundDestinationProps = { destination: NonNullable<StaffRefund["destination"]> };

/** Where a pending refund is to be paid; the customer may not have given it yet. */
const RefundDestination = ({ destination, }: RefundDestinationProps) => {
  if (!destination.sheba && !destination.cardNumber) return <p>مقصد بازپرداخت هنوز ثبت نشده است.</p>;

  return (
    <p>
      {destination.holderName ?? ""}
      {destination.sheba ? <> — شبا: <bdi dir="ltr">{formatSheba(destination.sheba) ?? destination.sheba}</bdi></> : null}
      {destination.cardNumber
        ? <> — کارت: <bdi dir="ltr">{formatCardNumber(destination.cardNumber) ?? destination.cardNumber}</bdi></>
        : null}
    </p>
  );
};

export type RefundListProps = { busy: boolean; refunds: StaffRefund[]; run: RunOrderOperation };

/** The refunds of the order; a pending one shows its destination and the settle and reject forms. */
export const RefundList = ({ busy, refunds, run, }: RefundListProps) => {
  if (refunds.length === 0) return null;

  return (
    <ul className="order-actions__refunds">
      {refunds.map((refund) => (
        <li key={refund.id}>
          <p>
            {refund.amount === null ? "مبلغ نامشخص" : formatMoney(money(refund.amount, "IRT"))}
            {" — "}
            {refundCauseLabels[refund.cause]}
            {" — "}
            {refundStatusLabels[refund.status]}
            {refund.transferReference ? ` — شناسه انتقال: ${refund.transferReference}` : null}
          </p>
          {refund.destination ? <RefundDestination destination={refund.destination} /> : null}
          {refund.status === "pending" ? <PendingRefundForms busy={busy} refundId={refund.id} run={run} /> : null}
        </li>
      ))}
    </ul>
  );
};
